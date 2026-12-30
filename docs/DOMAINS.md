# Domain Management System (Domain Core) — architecture & operations

Phase 1 operational provider: **Vercel Domains Registrar API**. The architecture
admits ResellerClub / Openprovider / any registrar through ONE interface
without touching Domain Core (spec §1).

## Architecture

```
Customer UI (/dashboard/domains)          Admin UI (/admin/domains)
        │                                          │
        ▼                                          ▼
 /api/domains/* (customer, rate-limited)   /api/admin/domains/* (admin)
        └──────────────┬───────────────────────────┘
                       ▼
        src/modules/domains/*  = DOMAIN CORE
          order-service    — orders, financial snapshots, job executors
          search-service   — availability + cache + suggestions
          lifecycle        — transitions, reconcile, daily sweep
          validation       — IDN/punycode, contact, nameservers
          pricing          — markup math (snapshotted per order)
          access           — ownership guards (IDOR)
        │                        │
        │ billing bridge         │ adapter contract (types.ts)
        ▼                        ▼
 src/modules/billing/         src/modules/domains/adapters/
   payment-gateway.ts           vercel.ts   ← phase-1 operational
   (checkout/settle)            stub.ts     ← TEST-ONLY (never in prod)
                                registry: adapters/index.ts
```

Hard rules (all enforced in code + tests):

1. **Domain Core never speaks provider HTTP.** It only consumes the
   `DomainAdapter` interface. Raw provider req/res are captured per-operation,
   **redacted** (no tokens, no contact PII) and stored on
   `DomainOrder.providerLogJson` for diagnostics.
2. **Domain Core never calls a payment gateway.** It asks the billing layer
   (`startDomainCheckout` / `settleDomainCheckout`). Registration starts ONLY
   after a verified payment (`confirmOrderPaid`). A payment that succeeds while
   registration deterministically fails lands in `REFUND_PENDING` → admin
   "Mark refunded" (credit adjustment). No money path is ever dropped.
3. **A timed-out submit is NEVER re-sent.** TIMEOUT / 5xx during registration
   → order `PENDING_UNKNOWN` + a SYNC probe job. Only provider status queries
   (`getRegistrationStatus`, availability probes) may advance such an order.
4. **One ACTIVE order per domain name.** Order creation holds a per-name PG
   advisory lock (`pg_advisory_xact_lock(hashtext('domain-order:<name>'))`)
   and re-checks for an existing ACTIVE order inside the same transaction —
   two simultaneous purchases (same or different customers) cannot both pass
   (e2e-proven).
5. **No silent fallback.** Provider misconfiguration returns coded errors
   (`DOMAINS_DISABLED` / `DOMAINS_PROVIDER_UNKNOWN` / `DOMAINS_NOT_CONFIGURED`);
   availability outages produce honest `Unknown` rows, never fabricated answers.
6. **Unsupported = unsupported.** Capabilities missing from an adapter (e.g.
   Vercel has no `cancelOrder`, no `getDomainDetails`) throw
   `DomainAdapterError("UNSUPPORTED")`; the UI hides those features
   (capability-gated rendering). Nothing is simulated.

## Data model (prisma)

| Model | Purpose |
|---|---|
| `ManagedDomain` | the customer-facing ASSET (survives site deletion; attaches to sites via `SiteDomain.domainId`, born VERIFIED for registered domains) |
| `DomainOrder` | financial + execution record; BOTH prices snapshotted at creation — provider price changes never rewrite history |
| `DomainEvent` | immutable audit/history for every sensitive operation |
| `DomainJob` | PG-table queue (same FOR UPDATE SKIP LOCKED + heartbeat + orphan sweep machinery as `BuildJob`); types REGISTER / RENEW / SYNC / NAMESERVERS |
| `TldPolicy` | per-TLD sellability, period bounds, markup override; seeded from the provider's real TLD catalog ("Refresh TLD catalog") |
| `DomainSearchCache` | availability cache, admin-configurable TTL (browsing only — purchase always re-verifies) |

Lifecycle statuses (`ManagedDomainStatus`): PENDING_REGISTRATION, REGISTERING,
ACTIVE, REGISTRATION_FAILED, RENEWAL_PENDING, EXPIRING, EXPIRED,
TRANSFER_PENDING, SUSPENDED, REDEMPTION, CANCELLED, UNKNOWN (needs
reconciliation). Transitions are test-locked (`tests/unit/domains-lifecycle`).

## Vercel Registrar API mapping (checked 2026-12-30)

| Adapter method | Endpoint |
|---|---|
| searchAvailability | `POST /v1/registrar/domains/search` (1–200 names) |
| getPricing | `GET /v1/registrar/domains/{domain}/price` (→ purchasePrice / renewalPrice / transferPrice) |
| getSupportedTlds | `GET /v1/registrar/tlds/supported` |
| getContactSchema | `GET /v1/registrar/domains/{domain}/contact-info/schema` (domain-keyed) |
| getContactVerification | `GET /v1/registrar/domains/{domain}/contact-verification` (→ {verified\|verifyBy\|email}; 400 `bought_too_recently` in the first 30 min) |
| registerDomain | `POST /v1/registrar/domains/{domain}/buy` (`expectedPrice` enforced server-side) |
| getRegistrationStatus | `GET /v1/registrar/orders/{orderId}` |
| renewDomain | `POST /v1/registrar/domains/{domain}/renew` (returns a NEW orderId — completion is polled via the order status, never assumed) |
| setAutoRenew | `PATCH /v1/registrar/domains/{domain}/auto-renew` → 204 |
| updateNameservers | `PATCH /v1/registrar/domains/{domain}/nameservers` → 204 (no GET read-back endpoint — write-only) |
| transferDomain (INTO Vercel) | `POST /v1/registrar/domains/{domain}/transfer` (`authCode` + `expectedPrice` required) + `GET /v1/registrar/domains/{domain}/transfer` (status keyed by DOMAIN, not transfer id) |
| auth-code (outbound) | `GET /v1/registrar/domains/{domain}/auth-code` |
| cancelOrder | **not offered by the API → UNSUPPORTED** (zero DELETE methods in the OpenAPI spec — re-verified 2026-12-30) |
| getDomainDetails | **no registrar endpoint → UNSUPPORTED** (order-status reconciliation instead) |

Auth: `Authorization: Bearer $DOMAINS_VERCEL_TOKEN`, optional team scope via
`DOMAINS_VERCEL_TEAM_ID`. Search/pricing/TLD/contact-schema endpoints work
without a token; all write endpoints require it. Error codes are **snake_case**
(`domain_not_available`, `expected_price_mismatch`, `tld_not_supported`,
`language_code_required`, `bought_too_recently`, …) and are mapped to adapter
codes in `adapters/vercel.ts` — an unmapped 4xx is non-retryable and lands the
order in REFUND_PENDING (never stranded in PAID). Rate limits answer
`429 rate_limited` → `RATE_LIMITED` → job-level retry with backoff.

## Environment

| Variable | Required | Meaning |
|---|---|---|
| `DOMAINS_VERCEL_TOKEN` | for provider `vercel` | Vercel access token with registrar scope |
| `DOMAINS_VERCEL_TEAM_ID` | no | team-scoped registrar account |
| `DOMAINS_TEST_ADAPTER` | no (tests only) | `1` registers the test-only stub adapter — REFUSES to activate when `NODE_ENV=production` |

Feature switch lives in **Admin → Domains → Settings → "Active registrar
provider"** (`Setting.domainProvider`). Empty = the whole Domains feature is
OFF: customer surfaces show a disabled notice and every API refuses.

## Sandbox vs live

- **Payments** reuse the existing billing provider switch
  (Admin → Settings): `mock` = instant dev settle, `zarinpal` = real gateway
  (sandbox flag `zarinpalSandbox`). The domain pipeline does not care — it
  only consumes the settlement result.
- **Registrar**: the Vercel registrar API has **NO sandbox/test mode** — every
  `buy` bills a real payment method. For safe exercising use the test-only
  stub adapter (`DOMAINS_TEST_ADAPTER=1 DOMAINS_STUB_SCRIPT=<file>`, local/dev
  only) exactly like `scripts/e2e-domains.mjs` does. To go live:
  1. set `DOMAINS_VERCEL_TOKEN` (+ optional team id),
  2. Admin → Domains → Settings → provider `vercel` → Save,
  3. "Refresh TLD catalog" to pull the real supported-TLD list,
  4. verify with a single cheap TLD purchase, then enable for customers.
  Suggested rollout: keep `domainProvider` empty until the live smoke passed.

## Tests

- Unit (`tests/unit/domains-*`): validation/IDN, pricing snapshots, suggester,
  adapter contract with injected fetch (success/UNAVAILABLE/PRICE_CHANGED/
  TLD_UNSUPPORTED/TIMEOUT/RATE_LIMITED/AUTH/429, log redaction, honest
  UNSUPPORTED), lifecycle transitions + provider-state application, IDOR
  access guards, queue-policy retry integration.
- E2E (`scripts/e2e-domains.mjs`, stub provider + mock payments): happy
  registration → ACTIVE, duplicate prevention (same + second customer),
  SUBMITTED never re-sent, renewal happy/failure→refund flow, nameservers
  (incl. IP rejection), IDOR (read + mutate), payment failure → order
  cancelled + name freed, provider misconfig → coded error, deterministic
  register failure → REFUND_PENDING, admin reconciliation.

## Known limitations (honest list)

1. **No Vercel sandbox** — live testing spends real money (see rollout above).
2. **No provider "domain details" endpoint** — expiry/status reconciliation
   for SUBMITTED/UNKNOWN orders relies on order status + availability probes;
   a fully provider-mirrored sync is impossible until Vercel publishes one.
3. **No order cancellation** — a paid order that cannot complete goes through
   the refund/credit flow (admin), not provider-side cancellation.
4. **Registrant email verification** — Vercel requires the registrant email to
   be confirmed within 15 days (auto-verified only when it matches the Vercel
   account owner email); otherwise the domain goes on `clientHold`. The
   contact email is collected at purchase; customers should use the email of
   the Vercel account owner when possible.
5. **ICANN 60-day transfer lock** after registration (registry policy).
6. **Prices are USD** (converted to Rial at checkout by the existing
   `rialPerUsd` mechanism).
7. **DNS management is not in phase 1** — the registrar API exposes
   nameservers only; DNS records are a provider-DNS concern (Vercel DNS or
   external), surfaced as `dnsStatus` when the provider reports it.
8. **Auto-renew semantics (financing guard, audit 2026-12-30)** — registrar-side
   auto-renew would auto-bill the PLATFORM's own payment method at expiry
   while no customer-side funding mechanism (wallet auto-charge) exists yet.
   It is therefore DISABLED and REFUSED in code: purchases always register
   with `autoRenew=false`, `autoRenew=true` is rejected with
   `DOMAIN_AUTORENEW_NO_FINANCING` (409), and the Setting default is false.
   Expiry warnings fire via the daily sweep (`domainRenewalWarningDays`);
   customers renew manually. Revisit when wallet auto-charge ships.
9. Refunds are recorded as credit adjustments (admin "Mark refunded"); the
   actual money movement happens in the payment gateway dashboard.
