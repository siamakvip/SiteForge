# Growth ↔ Finance Integration Contract (0.18.0)

The single source of truth for how the Growth & Offers Engine connects to the
Finance Core. Written when the integration shipped (commit history: v0.18.0);
update this file whenever either side changes its side of the contract.

## 1. Ownership contract

| Domain | Owner | Notes |
|---|---|---|
| GrowthEvent (SERVED/IMPRESSION/CLICK/DISMISSED/CONVERTED/ELIGIBLE), Offer, Campaign, Segment, Frequency, Attribution, Promotion & its redemption ledger | **Growth** (`src/modules/growth/`) | the ONLY writer of growth tables |
| Order, OrderItem, Invoice (+ lines), PaymentTransaction, Wallet, WalletReservation, RefundRecord, Ledger, Webhook inbox | **Finance** (`src/modules/finance/`) | the ONLY financial source of truth |
| DomainOrder + registrar lifecycle | **Domain Core** (`src/modules/domains/`) | settled through the Billing gateway (`startDomainCheckout`/`confirmOrderPaid`) |

Hard rules (enforced in code, kept green by unit tests):

- **No money logic in Growth.** `GrowthAttribution.valueMinor` and
  `GrowthPromotionRedemption.discountMinor` are analytics copies written from
  Finance data — they never feed a payment, wallet, refund or ledger path.
- **No parallel price truth.** Discounts are computed by Finance's pricing
  engine (`allocateLineDiscount` in `finance/pricing.ts`) from the live
  catalog snapshot; Growth only decides WHO/WHEN/WHAT may be discounted.
- **No Wallet/Ledger writes from Growth.** Promotional wallet credit (future)
  must go through Finance's wallet service — a product-price discount and a
  wallet/promotional credit are DIFFERENT instruments and are never conflated.
- Import direction is one-way: `finance/*` and `domains/*` may import
  `@/modules/growth/{attribution,promotions}` (fail-safe hooks). Growth never
  imports finance modules — it reads shared tables (CatalogProduct, Plan)
  directly when needed.

## 2. Attribution — `growth=<eventId>` → order → conversion

### Lifecycle

```
SERVED (GrowthEvent, id = eventId handed to the client)
   │  customer clicks the offer CTA  →  URL carries ?growth=<eventId>
   ▼
CLAIM  (GrowthAttribution row, status PENDING)   ← at ORDER creation, inside
   │                                               the creating transaction
   ▼
FINALIZE (status ATTRIBUTED + idempotent CONVERTED GrowthEvent)  ← only when
   │                                                               the order is
   │                                                               FULLY PAID
   ▼
REVERT (status REVERTED + event marked reverted:<reason>)  ← only on FULL refund
```

### Claim policy (order creation)

- Entry points: `POST /api/billing/v2/orders` (`growthEventId` body field) and
  `POST /api/domains/purchase` / `POST /api/domains/[id]/renew`
  (`growthEventId`). The client helper `src/lib/growth-attribution.ts` lifts
  `?growth=` from the landing URL into the tab's sessionStorage and scrubs it
  from the address bar.
- Validated server-side in `growth/attribution.claimAttribution` (inside the
  order-create transaction):
  1. **Ownership**: the SERVED row must exist AND belong to the calling
     customer. Unknown id, foreign id and non-SERVED id all return the same
     `event_not_found` — no probing surface.
  2. **Window**: `now − served.createdAt ≤ Setting.growthAttributionWindowHours`
     (admin-adjustable, default **72 h**, clamped 0..8760). The window applies
     at CLAIM time; a claimed attribution stays valid through settlement even
     if payment happens later.
  3. **Product binding**: catalog offers must find their SKU among the order
     items; domain offers must match the order action (`REGISTER`/`RENEW` via
     `productRef`). `plan` offers are NOT claimable on finance orders (legacy
     plan checkout is not wired — documented limitation) and non-domain offers
     never claim domain orders.
  4. **Reuse**: `servedEventId` is UNIQUE — one conversion per served event
     ever; a second order reusing the event gets `event_consumed`.
- **Last click wins per order**: a later PENDING claim replaces an earlier one
  (delete + re-create). Finalized (ATTRIBUTED/REVERTED) orders cannot be
  re-claimed. Both candidate events always belong to the same customer.
- **Attribution never fails an order.** Every rejection returns
  `{ applied: false, reason }` and Finance records it in the ORDER_CREATED
  BillingEvent (`growthAttributionRejected`); infrastructure failures are
  caught, logged, and left recoverable.

### Multiple clicks / offers / orders (documented behavior)

| Scenario | Behavior |
|---|---|
| Same event, same order retried | idempotent — same attribution row returned |
| Same event, different order | `event_consumed` — an event converts once ever |
| Two orders, two events (multi-tab/multi-device) | each order attributes its own event |
| Two orders, one event | first order wins; second gets `event_consumed` |
| Order cancelled (unpaid) | PENDING claim RELEASED — the click stays claimable by a new order within the window |
| Payment failed / late | nothing changes — the claim stays PENDING until the order settles or is cancelled |
| Different offers clicked before one purchase | the LAST claimed event before the order wins (last click) |

### Finalization (settlement)

- Finance orders: `finalizeAfterSettlement` (post-commit) fires when
  `paidMinor ≥ totalMinor` — exactly once per order, idempotent on replay
  (`@@unique([servedEventId, type])` + status short-circuit). A checkout
  redirect, provider pending state, or partial settlement NEVER converts.
- Domain orders: `confirmOrderPaid` — the single race-safe `PENDING_PAYMENT →
  PAID` writer — fires the same idempotent finalize (value =
  `salePriceUsdCents`, USD-cents).
- Conversion value = the settled order total (finance) / USD-cents sale price
  (domain). This is an analytics copy; Finance's snapshots remain the truth.

### Refunds & cancellation

| Finance state | Attribution effect |
|---|---|
| order cancelled while unpaid | PENDING claim released (event claimable again) |
| payment failed | nothing — claim stays PENDING |
| partial refund | conversion KEPT (net revenue reads Finance `refundedMinor`) |
| full refund (REFUNDED) | conversion REVERTED — funnel row kept with `detailReason=reverted:full_refund`; admin analytics EXCLUDE reverted conversions from conversion-rate and revenue metrics |
| order voided pre-payment | same as cancel (release) |

Discount redemptions are NOT restored by refunds (consumption is final once
APPLIED) — see §3.

### Recovery (requirement: conversion must be re-registerable)

- If the finalize write fails after settlement, the claim stays PENDING and
  `POST /api/admin/growth/attributions/reclaim` finalizes it (idempotent
  sweep; also releases claims of cancelled orders). Safe to schedule.
- Claim rows are cheap; the sweep is bounded (`scope`, default 200, max 500).
- Webhook reliability is unchanged: duplicate provider events are deduped at
  `PaymentEvent (provider,eventId)`; settlement is idempotent; out-of-order
  events cannot regress terminal states (Finance state machine). The growth
  hooks add no new webhook behavior.

## 3. Promotions & discounts

### Division of labor

- **Growth** owns the promotion record (code, window, product/category scope,
  customer scope incl. segment, usage caps, code mode public|single, status
  machine) and the redemption ledger (`GrowthPromotionRedemption`).
- **Finance** owns the money: `allocateLineDiscount` computes per-line
  `discountMinor` (BigInt, floor rounding, per-line cap at line gross, fixed
  spread left→right), `computeLine` folds it into `taxable → tax → total`,
  and the amounts are SNAPSHOTTED on the Order and copied to the Invoice
  (subtotal/discount/tax/total + per-line discount). Catalog edits never
  rewrite a past order.

### Application path (all server-side)

1. Client sends ONLY `discountCode` (a string) on order creation — never an
   amount; there is no client-side discount arithmetic anywhere.
2. `resolvePromotionForOrder` (pre-tx): code lookup (normalized uppercase),
   ACTIVE status, window, currency, min-subtotal, product/category scope,
   customer scope (explicit list / single-code binding / segment evaluation
   against the real profile), usage caps. Unknown/inactive/misused codes all
   return the same `code_not_found` — no oracle.
3. Inside the order-create transaction: per-promotion advisory lock → cap
   re-check (`promoCapsStillOk`) → allocation → order rows with discounts →
   redemption row (`@@unique([promotionId, orderType, orderId])` makes the
   same-order retry idempotent). Cap failure aborts the whole creation — the
   client retries without the code.
4. Order POST response reports `discount: { code, slug, discountMinor }`;
   invalid codes fail with 400 `GROWTH_PROMO_CODE_INVALID` + `detail` reason.

### Policies

- **One discount per order** — `combinable: true` is refused by validation
  (combination engine is a future phase, never silently allowed).
- **Codes**: public codes work for every eligible customer; `single` codes are
  additionally bound to `customerUserIds`. Codes are normalized (trim,
  uppercase, spaces collapse) so `WITH SPACE` and `WITHSPACE` are one code —
  no variant abuse.
- **Caps hold under concurrency** (advisory lock + in-tx re-check + unique
  index). Cancelled orders VOID their redemption rows → caps are freed.
  Refunds do NOT restore consumption (documented anti-abuse stance).
- **Promotional credit ≠ price discount**: wallet top-ups are catalog products
  and a promotion may technically discount one, but promotional wallet credit
  (future feature) must always flow through Finance's wallet service — this
  engine never writes wallet/ledger rows.
- **Refund coordination**: refunds operate on actually-paid amounts (the
  discount is part of the frozen price snapshot); no separate "discount
  refund" exists, and partial refunds pro-rate nothing in Growth.

## 4. New/changed APIs (summary)

| Route | Change |
|---|---|
| `POST /api/billing/v2/orders` | accepts `growthEventId`, `discountCode`; response may include `attribution` + `discount` |
| `POST /api/domains/purchase` | accepts `growthEventId` |
| `POST /api/domains/[id]/renew` | accepts `growthEventId` |
| `GET/POST /api/admin/growth/promotions` | promotions admin (RBAC + audited) |
| `PATCH/DELETE /api/admin/growth/promotions/[id]` | edit / delete (delete refused once redemptions exist) |
| `GET /api/admin/growth/essential` | essential-offer oversight (reasons + 7-day served share) |
| `POST /api/admin/growth/attributions/reclaim` | recovery sweep `{scope?}` → counts |

New error codes: `GROWTH_PROMO_INVALID`, `GROWTH_PROMO_CODE_INVALID` (400 —
`detail` carries the reason), `GROWTH_PROMO_NOT_FOUND` (404),
`GROWTH_PROMO_SLUG_TAKEN`, `GROWTH_PROMO_HAS_REDEMPTIONS`,
`GROWTH_PROMO_ARCHIVED_CONFLICT` (409).

## 5. Migration & data repair (existing databases)

- `20270101100000_growth_first_domain_audience_fix` — repairs the seeded
  `register-first-domain` offer in EXISTING databases (the 0.17.1 seed shipped
  a segment fallback that re-allowed customers who already own a managed
  domain). The UPDATE matches ONLY rows still structurally equal to the
  known-broken JSON; admin customizations are untouched; idempotent.
- `20261230224143_growth_attribution_promotions_essential` — new tables
  (GrowthAttribution, GrowthPromotion, GrowthPromotionRedemption),
  `GrowthOffer.essentialReason` + essential index, and
  `Setting.growthAttributionWindowHours` (default 72). Additive only — no
  destructive change, safe on a populated database.
- The seed remains create-only: it never clobbers admin edits.

## 6. Remaining limitations (honest list)

1. **Legacy plan checkout** (old `Payment` table flow) neither claims
   attribution nor consumes discounts; `plan` offers are excluded from
   finance-order claims by design until that flow migrates onto Finance Core.
2. **No customer-facing discount-code UI yet** — the API + snapshot path is
   complete and E2E-tested; the checkout surface lands with the catalog
   purchase flows.
3. **Discount combination** (`combinable`) is reserved — one discount per
   order in this phase.
4. **Segment-scoped promotions** evaluate the segment at order time (correct
   but not cached); very high-volume codes should prefer explicit customer
   lists or product scopes.
5. **Conversion reversal is 1:1 with FULL refunds only** — a refund that
   crosses the full threshold after a partial refund flips the conversion
   (analytics-only impact; Finance money is unaffected either way).
