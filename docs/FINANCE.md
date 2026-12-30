# Finance Core (v2 billing) — architecture, API & operations

Phase 1 of the financial subsystem per the finance spec (§1–§16): **Customer
Billing Profile, Catalog, Orders, Quotes, Invoices, Payment Core, Stripe +
Dodo adapters, Wallet double-entry ledger** — independently usable and tested.
Phase 2 (subscriptions lifecycle/dunning/entitlements) and Phase 3 (credit
notes, tax engine, usage billing, analytics) build on this base WITHOUT
schema breaks; their extension points are named below.

## Architecture

```
Customer UI (/dashboard/billing/*)         Admin UI (/admin/finance)
        │                                          │
        ▼                                          ▼
 /api/billing/v2/* (rate-limited)          /api/admin/finance/*
        └──────────────┬───────────────────────────┘
                       ▼
        src/modules/finance/*  = FINANCE CORE
          payments-core  — checkout/settlement/sync/refunds (the money brain)
          wallet         — double-entry ledger + reservations (atomic)
          orders         — central orders, payment ≠ fulfillment
          invoices       — documents with frozen party snapshots
          quotes         — proforma documents (advisory only)
          catalog        — products/prices; orders snapshot everything
          pricing        — pure math (totals/tax-bps/proration/refund bounds)
                           + promotion discount allocation (0.18.0)
          state          — test-locked transition tables
          webhooks       — ingest (verify→store→process→DLQ/replay)
          reconciliation — difference checks + declarative resolution
          provisioning   — handler registry (wallet_credit, legacy_plan, none)
          numbering      — atomic document numbers (policy-adjustable)
          admin          — provider configs (encrypted), overview, profiles
        │                                │
        │ adapter contract (types.ts)    │ jobs (PG queue, 3rd table)
        ▼                                ▼
 src/modules/finance/adapters/       FinanceJob — PAYMENT_SYNC / REFUND_SYNC /
   stripe.ts  dodo.ts  mock.ts        ORDER_FULFILL_RETRY / INVOICE_PAST_DUE /
   provider-products.ts registry     RESERVATION_EXPIRE (same worker loop)
```

Hard rules (enforced in code + tests):

1. **Money is BigInt in the smallest unit.** Floats are forbidden
   (`finance-currency.test.ts` locks integer parsing; over-precise decimals
   are REJECTED, never rounded silently). The wire format for amounts is
   strings (`"1250"`), converted at the boundary by `moneyFromJson`.
2. **Billing never sees provider shapes.** Stripe/Dodo structs live only in
   `adapters/*`; everything crosses the `Normalized*` contract
   (`src/modules/finance/types.ts`). Unsupported operations are refused by
   capability flags (`capabilities.refund` etc.), never simulated.
3. **The ledger is append-only.** `postJournal` validates Σdebit=Σcredit,
   single currency, positive amounts. Corrections are REVERSAL entries
   (`reversalOfId`); there is no update/delete path for journal rows.
4. **Wallet mutations are serialized** by a per-(user,currency) PG advisory
   lock (`withWalletLock`). Concurrent wallet payments on one order cannot
   double-spend (e2e-proven).
5. **Payment ≠ fulfillment.** Settlement moves the order to PAID; the
   provisioning handlers decide COMPLETED. Handler failure leaves the order
   PROCESSING + `fulfillmentStatus=FAILED` + a retry FinanceJob — money is
   never rolled back because a handler crashed.
6. **Settlement is idempotent and proof-based.** Only PENDING/PROCESSING
   transactions settle; amount must match; CANCELLED/EXPIRED transactions and
   cancelled orders NEVER silently absorb a late success — they land in
   `RECON_DIFFERENCE` for the admin (spec: unclear money is never auto-guessed).
7. **Failover only for NEW attempts.** A checkout switch to another provider
   while one is UNRESOLVED is refused (`FIN_CHECKOUT_PENDING`); a stale
   same-provider session (>1h) is deterministically expired and replaced;
   a fresh one resumes the SAME session (no double checkouts).
8. **Credentials are encrypted at rest** (AES-256-GCM, `lib/secret-box.ts`),
   masked in admin APIs, decrypted per-request server-side only. No card data
   is ever stored — hosted checkout only.
9. **Webhooks: verify → store → process.** The unique (provider,eventId)
   constraint dedupes concurrent deliveries; failures retry (attempts++,
   provider redelivers on 5xx), exhausted attempts become DEAD (DLQ) and are
   admin-replayable from the stored payload.

## Data model (prisma — `finance_core_v2` migration)

| Model | Purpose |
|---|---|
| `BillingProfile` | billing identity, structurally separate from `User` (spec §2) |
| `CatalogProduct` / `CatalogPrice` | sellable items; price changes deactivate the old row (orders keep snapshots) |
| `Quote` | proforma with validity window; conversion re-resolves prices |
| `Order` / `OrderItem` | central order; status + paymentStatus + fulfillmentStatus are independent |
| `Invoice` / `InvoiceLine` | DRAFT → OPEN (finalize = frozen snapshots) → … ; corrections via credit notes (Phase 3) |
| `PaymentTransaction` | one normalized row per attempt (provider/wallet/split) |
| `PaymentEvent` | webhook inbox + DLQ (unique provider+eventId) |
| `RefundRecord` | full/partial refunds; original-method OR wallet destination |
| `ProviderConfig` | enabled/mode/encrypted credentials/currencies/priority/health |
| `ProviderProductMap` | Dodo MoR requires registered products — get-or-create cache |
| `NumberingSequence` | atomic numbering (INSERT…ON CONFLICT…RETURNING), admin-adjustable prefix/padding |
| `LedgerAccount` / `JournalEntry` / `JournalLine` | the double-entry ledger |
| `WalletReservation` | funds HELD for a specific order between reserve and capture/release |
| `FinanceJob` | finance queue (same machinery as BuildJob/DomainJob) |
| `BillingEvent` | finance audit trail (actor recorded) |

Status machines (all test-locked in `tests/unit/finance-state.test.ts`):

- Order: `DRAFT → PENDING_PAYMENT → PAID → PROCESSING → COMPLETED`, refund
  branches `PARTIALLY_REFUNDED/REFUNDED`, plus `CANCELLED/FAILED`.
- Invoice: `DRAFT → OPEN → PARTIALLY_PAID/PAID/PAST_DUE/VOID/UNCOLLECTIBLE`.
- Payment: `PENDING → PROCESSING → SUCCEEDED/FAILED/CANCELLED/EXPIRED`
  (terminal is terminal — webhooks cannot resurrect).

## Wallet ledger

Chart (per currency): `WALLET:{userId}:{CUR}:{CASH|PROMO|REFUND|MANUAL}`
(available) + `WALLET:{userId}:{CUR}:HELD` (reserved) + platform accounts
`PLATFORM:CASH/REVENUE/REFUNDS/ADJUSTMENTS:{CUR}`.

Posting rules:

- **Top-up settled** → `TOPUP` entry: DEBIT `PLATFORM:CASH`, CREDIT wallet CASH.
- **Wallet payment** → `PAYMENT` entry: DEBIT kind accounts (spend order
  PROMO → REFUND → MANUAL → CASH), CREDIT `PLATFORM:REVENUE`.
- **Split reservation** → `RESERVE`: available kinds → HELD; capture on
  provider settlement (`PAYMENT`: HELD → REVENUE); release on failure.
- **Refund → wallet** → `REFUND_CREDIT`: `PLATFORM:REFUNDS` → wallet REFUND.
- **Admin adjust/gift** → `ADMIN_ADJUSTMENT`/`GIFT` entries with mandatory
  reason; negative adjustments refuse to overdraw.

Promotional credit is spendable but never withdrawable/refundable-to-card.
Provider-side cash movement (payouts, card refunds) lives in the provider
dashboard — the internal ledger tracks wallet liability + wallet-settled
revenue; the reconciliation view correlates the two (spec §12).

## Adapter mapping (official docs, checked 2026-12-30)

| Contract method | Stripe (SDK `stripe@23`) | Dodo (SDK `dodopayments@2.68`) |
|---|---|---|
| createCheckout | `checkout.sessions.create` (inline `price_data`, 24h expiry) | `checkoutSessions.create` (**registered product required** → `ProviderProductMap` get-or-create) |
| retrievePayment | `checkout.sessions.retrieve` (+expand payment_intent); `complete+unpaid` = async → processing, never guessed | `payments.retrieve`; only `succeeded/failed/cancelled` are terminal |
| refundPayment | `refunds.create` (flat amount, idempotency key) | `refunds.create` (full = no items; partial = item-based) |
| verifyWebhook | `webhooks.constructEvent` (HMAC-SHA256 `t.v1`, 5-min tolerance) | standard-webhooks `webhooks.unwrap` (`{id}.{ts}.{body}`, base64 key) |
| settle events | `checkout.session.completed(paid)`, `async_payment_succeeded`, `payment_intent.succeeded` | `payment.succeeded` (the ONLY success signal) |
| refund events | `charge.refunded` | `refund.succeeded` / `refund.failed` |
| disputes | `charge.dispute.created` recorded | `dispute.*` recorded (full flow = Phase 2) |

Both providers: at-least-once delivery, out-of-order events — handled by the
state machine + dedupe + `PAYMENT_SYNC` pull jobs (never by trusting the
event stream order).

## Environment

| Variable | Required | Meaning |
|---|---|---|
| `FINANCE_ENCRYPTION_KEY` | production: yes | 32-byte hex/base64 or passphrase for credential encryption (falls back to AUTH_SECRET derivation) |
| `FINANCE_TEST_ADAPTER` | no (tests only) | `1` registers the dev-only mock adapter — refuses `NODE_ENV=production` |

Stripe/Dodo credentials are NOT env vars: Admin → Finance → Providers stores
them encrypted per row (test/live mode per provider). Webhook endpoints:

- Stripe: `{PUBLIC_BASE_URL}/api/webhooks/payments/stripe` (events:
  checkout.session.completed, async_payment_*, payment_intent.*,
  charge.refunded, charge.dispute.created)
- Dodo: `{PUBLIC_BASE_URL}/api/webhooks/payments/dodo` (events:
  payment.succeeded/failed, refund.*)

## API (customer)

| Route | Purpose |
|---|---|
| `POST /api/billing/v2/orders` | create order from catalog items (idempotencyKey honored; 0.18.0: accepts `growthEventId` + `discountCode`, response may include `attribution`/`discount`) |
| `GET /api/billing/v2/orders` / `[id]` | list / detail (ownership-enforced) |
| `POST /api/billing/v2/orders/[id]/checkout` | `{method:"provider"|"wallet"|"split"}` |
| `POST /api/billing/v2/orders/[id]/cancel` | cancel while PENDING_PAYMENT (also releases the growth attribution claim + voids discount redemptions) |
| `GET /api/billing/v2/wallet` | balances per currency + ledger rows + HELD invariant |
| `GET /api/billing/v2/invoices` / `[id]` | list / detail (`?format=html` printable) |
| `GET/PUT /api/billing/v2/profile` | billing profile |
| `GET /api/billing/v2/catalog` | active products |

## Growth integration (0.18.0 — read `docs/GROWTH-FINANCE-INTEGRATION.md` first)

Finance stays the ONLY financial source of truth; the Growth engine is a
consumer of finance facts, never a writer of money:

- **Attribution**: order creation claims a SERVED growth event
  (`growth/attribution.claimAttribution`, fail-safe inside the creating
  transaction); settlement finalizes the conversion
  (`finalizeAfterSettlement` → `safeFinalizeGrowthAttribution`, fires only
  when the order is fully paid, idempotent); full refunds revert it
  (`notifyOrderRefundApplied` → status REVERTED, analytics exclude reverted
  rows); customer cancel releases the PENDING claim. Failed finalize writes
  are recovered by `POST /api/admin/growth/attributions/reclaim`.
- **Discounts**: the client sends only a code; Growth resolves eligibility
  (`growth/promotions.resolvePromotionForOrder`), Finance computes the money
  (`allocateLineDiscount`) INSIDE the order transaction under a per-promotion
  advisory lock and snapshots subtotal/discount/tax/total on the order +
  invoice. Cancelled orders void their redemption rows. No wallet/ledger
  writes, no parallel price truth, one discount per order.

## API (admin)

`/api/admin/finance/…`: `overview`, `orders`, `invoices`, `payments`
(transactions + webhook inbox), `refunds` (POST), `providers` (GET/PUT),
`providers/health` (POST), `reconciliation` (GET/POST resolve),
`reconciliation/probe` (POST, optional sync), `events/replay` (POST),
`wallet` (POST adjust/gift — reason mandatory), `customers/[id]`,
`catalog` (GET/PUT).

## Sandbox vs live

1. `npm run db:migrate` (applies `finance_core_v2`), `npm run seed` (creates
   the catalog presets incl. `wallet.topup`).
2. Local/dev: `FINANCE_TEST_ADAPTER=1` exposes the mock gateway — the
   checkout redirects to a clearly-labelled dev decision page; settlement
   flows through the SAME sync path as real providers.
3. Stripe test mode: put `sk_test_…` + `whsec_…` in Admin → Finance →
   Providers → stripe (mode `test`), enable, run the health check, pay with
   `4242 4242 4242 4242`; forward webhooks with `stripe listen
   --forward-to localhost:3000/api/webhooks/payments/stripe`.
4. Dodo test mode: `dodo_test_…` key, mode `test`; test cards in their docs;
   `dodo wh listen` for local webhook forwarding.
5. Go live: switch mode to `live`, rotate keys, re-run health checks, verify
   one cheap real payment end-to-end, then enable for customers.

E2E acceptance: `npx tsx scripts/e2e-finance.mjs` (13 scenarios: topup,
idempotency, wallet pay, split, insufficient funds, provider failure,
webhook duplicate, cancelled-order late payment, IDOR, refund, concurrent
double-pay, reconciliation, printable invoice).

## Reconciliation runbook

1. Admin → Finance → Reconciliation → run (GET): checks TX_WITHOUT_ORDER,
   ORDER_OVERPAID, PAID_ORDER_WITHOUT_PAYMENT, DUPLICATE_EVENT_PROCESSED,
   STALE_PENDING_TX, REFUND_EXCEEDS_PAID, WALLET_HELD_MISMATCH,
   WALLET_NEGATIVE_BALANCE, UNBALANCED_JOURNAL_ENTRY.
2. For any payment doubt: probe (`reconciliation/probe`) compares internal vs
   provider truth; "Probe + sync" advances the tx via provider status only.
3. Resolve a finding WITH a mandatory note — the action is recorded in
   BillingEvent (declarative; no silent mutations).
4. DLQ: Payments tab → DEAD events → Replay (re-processes the stored payload).

## Known limitations (honest list)

1. **Legacy plan checkout (Zarinpal/mock, `Payment` table) is untouched** —
   it keeps working in parallel; migrating it onto the new core (and the
   domain flow) is a documented roadmap item. No parallel "money truth":
   legacy rows remain the source for legacy flows, Finance Core for v2 flows.
2. **Invoices are PDF-via-print** (printable HTML endpoint); server-side PDF
   rendering needs a headless browser and is deferred.
3. **Tax = 0 by design** — the tax-category scaffold exists; real VAT/GST/sales-tax
   rules per jurisdiction arrive in Phase 3 (never guessed per country).
4. **Refund windows**: Stripe has no hard window; Dodo enforces a 30-day
   merchant window + one in-flight refund per payment — partial Dodo refunds
   need the provider item id (recorded when available; otherwise full refunds).
5. **Disputes/chargebacks are recorded** (events) but the full dispute
   workflow is Phase 2.
6. **Subscriptions/dunning/grace/entitlements** are Phase 2 — the existing
   plan activation continues via the `legacy_plan` provisioning handler; the
   `entitlementsJson` field is the Phase-2 consumption point.
7. **Credit notes as documents** are Phase 3; Phase 1 corrects via refunds.
8. Rate limiting is the existing in-process limiter (Redis move = SEC-10).
