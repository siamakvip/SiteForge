# Growth & Offers Engine (phase 1)

Central system for business offers — upsell, cross-sell, discounts, bundles,
plan upgrades, AI-credit nudges, renewal reminders — served through ONE
placement API so no page implements its own offer logic (spec §1).

Design principles:

- **Helpful, not intrusive.** Every offer passes eligibility, targeting,
  frequency caps and ranking before a customer ever sees it. An empty
  placement renders nothing.
- **Real products only.** An offer links to a REAL product — a finance
  catalog SKU (`CatalogProduct`), a subscription `Plan`, or the domain
  service — never a parallel price. Checkout offers are plain links and can
  never mutate an order amount.
- **Server-side truth.** Targeting/eligibility/frequency rules are validated
  and enforced in `src/modules/growth/`; the frontend only renders what the
  API returns.

## Architecture

```
src/modules/growth/
├─ types.ts        # placement registry, profile/context/candidate/DTO types
├─ rules.ts        # RuleNode engine (AND/OR/NOT, 14 operators) — pure
├─ segments.ts     # 13 seeded system segments as rule trees — pure
├─ frequency.ts    # caps: perDay/perWeek/cooldown/dismiss/lifetime/global — pure
├─ ranking.ts      # deterministic linear score — pure
├─ eligibility.ts  # the gate pipeline (campaign→product→consent→owned→audience→deny→caps→global→rank) — pure
├─ validation.ts   # admin input validation + campaign status machine — pure
├─ profile.ts      # buildCustomerProfile(): REAL data only (Subscription/Plan,
│                  # Site, ManagedDomain, AiCall usage, ledger wallet, OrderItem, Invoice)
├─ tracking.ts     # funnel events; interactions idempotent via @@unique([servedEventId, type])
├─ audit.ts        # GrowthAudit — admin action trail (spec §14)
└─ service.ts      # DB orchestration: servePlacement, admin CRUD, analytics, preview
```

Every decision layer is a pure function — `tests/unit/growth-*.test.ts`
covers the pipeline without a database; `scripts/e2e-growth.mjs` covers the
HTTP + DB behavior end to end.

### Gate order (spec §4: predictable conflict resolution)

1. **Campaign gate** — paused/draft/finished/out-of-window campaigns silence
   their member offers.
2. **Product availability** — catalog SKU / plan slug re-verified against the
   live catalog on every serve.
3. **Marketing consent** (`User.marketingOptIn`) — essential offers
   (renewal/expiry reminders) bypass this.
4. **Past-due financial guard** — a customer with a PAST_DUE subscription or
   overdue invoices is never pitched new sales (drop reason `past_due`).
   Essential product notices and offers whose audience explicitly includes the
   `past-due-customers` segment (debt-recovery campaigns) still pass.
5. **Ownership suppression** — an already-purchased SKU (finance order in a
   paid/fulfilled state) or the CURRENT plan is never re-offered unless the
   offer is marked `repurchasable`.
6. **Audience** — segment membership (any of) OR explicit rules. NOTE: rules
   and segments are ORed — use rules-only for conjunctive targeting.
7. **Exclusion rules** — deny ALWAYS wins over every allow above.
8. **Frequency caps** — lifetime max, per-day, per-week, cooldown, dismissal
   suppression (dismissal window always respected, essential included).
9. **Global daily cap** — max 12 distinct marketing offers per customer per
   day (essential exempt; offers already served today exempt).
10. **Ranking** — deterministic score, top-N per placement.

### Ranking (spec §8)

`score = priority·100 + essential·400 + contextMatch·30 + fresh·10 − dismissedEver·20 − fatigue`.

Deterministic (no randomness); tie-break by slug. Context relevance = any
positively matched `context.*` condition. The linear-score shape is the
extension point for predictive models (phase 3) — swap `scoreOffer`, keep the
pipeline.

### Frequency defaults

| Offer kind | perDay | perWeek | cooldown | dismiss suppression |
|---|---|---|---|---|
| Marketing | 3 | 10 | 6 h | 7 days |
| Essential | 2 | 14 | 20 h | 3 days |

`cooldownHours: 0` disables the cooldown (useful for tests/short campaigns).
Campaign-level `frequencyJson` overrides member offers (spec §10).

### Impressions vs served (spec §11)

`SERVED` = the API returned the offer (eventId = the SERVED event id, handed
to the client). `IMPRESSION` = the client reported the card was ≥50% visible
for ≥800 ms. The `@@unique([servedEventId, type])` index makes every
impression/click/dismiss/converted idempotent — retries and double mounts
cannot double-count (DB-enforced, not just code). Analytics compute CTR/
conversion from REAL impressions.

**Reservation + concurrency.** Every serve RESERVES a cap slot: the per-day /
per-week / lifetime / cooldown counters take the max of the impression-derived
value and the SERVED-derived value (`src/modules/growth/counters.ts`), and the
read-counters → select → write-SERVED section is serialized per customer with
a Postgres advisory lock (`growth:serve:<userId>`). Parallel tabs/devices can
therefore never push caps past their limits, and async impression beacons can
only confirm a reservation, never exceed it.

**Funnel ordering.** A CLICK/DISMISSED that arrives with no IMPRESSION yet
synthesizes the impression first (a click physically implies visibility), so
CTR and dismissal-rate denominators stay honest; late client impressions
degrade to duplicates.

**ELIGIBLE rows.** Only candidates that passed every gate but were stopped by
caps / the global cap / the ranking cut are persisted as ELIGIBLE, with the
drop reason in `GrowthEvent.detailReason` (cap_day, ranked_out, …). Gate-failed
candidates (audience, consent, ownership, past-due, …) write nothing — the
funnel metric keeps its documented meaning and page loads cannot flood the
event table.

## Placement API (customer)

```
GET /api/growth/offers?placement=<id>[&limit=1..8][&domainId=…][&siteId=…]
→ 200 { offers: [{ eventId, id, slug, type, title, description, icon,
                  cta: { label, href } | null, essential }], sessionId }
→ 400 GROWTH_PLACEMENT_UNKNOWN · 429 GROWTH_RATE_LIMITED (120/min/user)
Headers: Cache-Control: private, no-store (per-user data)
```

`placement` ids: `dashboard`, `dashboard_recommended`, `domain_search`,
`domain_detail`, `profile_billing`, `checkout` (phase 1) · `notifications`
(phase 2) · `wizard` (phase 3) — the registry lives in
`src/modules/growth/types.ts`.

```
POST /api/growth/events   { eventId, type: "impression" | "click" | "dismiss" }
→ 200 { recorded, duplicate }   (unknown/foreign eventId → 404)
```

The frontend (`src/components/growth/growth-slot.tsx`) is the ONLY renderer:
it fetches a placement, reports impressions/clicks/dismissals and renders
nothing when the response is empty. CTA hrefs carry `?growth=<eventId>` for
order attribution (shipped — see the contract below).

### Attribution contract (`growth=<eventId>` — SHIPPED in 0.18.0)

Attribution is WIRED end-to-end to Finance Core and Domain orders. Full
policy: `docs/GROWTH-FINANCE-INTEGRATION.md` (single source of truth).
Summary:

- CTAs carry `?growth=<eventId>` (server-generated). The client helper
  `src/lib/growth-attribution.ts` lifts the param into sessionStorage and
  forwards `growthEventId` on order creation (`/api/billing/v2/orders`,
  `/api/domains/purchase`, `/api/domains/[id]/renew`).
- `recordConversion`/`finalizeAttribution` (`src/modules/growth/tracking.ts`,
  `attribution.ts`) are the ONLY sanctioned conversion writers. The claim
  (`GrowthAttribution`, status PENDING) is validated INSIDE the order-create
  transaction: ownership (SERVED row + customer), claim window
  (`Setting.growthAttributionWindowHours`, default 72h), product binding
  (catalog SKU vs order items; domain action REGISTER/RENEW), and one-time
  reuse (`servedEventId @unique`). Last click wins per order; attribution
  NEVER fails a purchase — rejections are logged and reported.
- Conversion finalizes ONLY on a FULLY PAID order (finance
  `finalizeAfterSettlement`; domain `confirmOrderPaid`) — idempotent via
  `@@unique([servedEventId, type])`. Full refund → REVERTED (excluded from
  analytics); cancel → PENDING claim released; failed finalize → recovered by
  `POST /api/admin/growth/attributions/reclaim`.

## Promotion & discount engine (0.18.0)

`src/modules/growth/promotions.ts` + Finance's `allocateLineDiscount`.
Growth owns WHO/WHEN/WHAT (code, window, product/category scope, customer
scope incl. segment, global + per-customer caps, public vs dedicated codes);
Finance owns HOW MUCH (per-line BigInt allocation, snapshot on Order +
Invoice). The client sends ONLY a code string — all math and eligibility are
server-side; one discount per order (`combinable` refused); caps hold under
concurrency (per-promotion advisory lock + in-tx re-check + unique
redemption index); cancelled orders void their redemption (caps freed).
Admin: `/api/admin/growth/promotions` (+`[id]`), audited, Promotions tab in
`/admin/growth`.

## Essential-offer control (0.18.0)

Essential offers bypass marketing consent AND the global daily cap, so the
bypass is now gated: only `RENEWAL_REMINDER` offers may be essential, every
`essential=true` requires a documented `essentialReason` (audited on every
change), and `GET /api/admin/growth/essential` lists all essential offers
with their reason + real 7-day served share. Disable/pause via the normal
offer editor. Seeded renewal reminder carries its reason at seed time.

## Serve-time rule validation (0.18.0, fail-closed)

DB rows can hold broken rule trees (old versions, manual edits). Every serve
re-validates: a candidate with invalid audience/exclusion JSON drops with
`rule_error` (ONLY that offer — the placement keeps serving), invalid segment
definitions are excluded from evaluation, first occurrences are logged
(once per offer/segment per process) and surfaced via `ruleValid`/`ruleError`
on the admin offers list + preview drop reasons. `evalCond` also fails closed
on unknown operators (condition → false), and empty `{}` / `all:[]` trees are
rejected by `validateRules` before they could ever match everything.

## Admin API (RBAC: `requireApiAdmin`, every mutation audited)

| Route | Methods | Purpose |
|---|---|---|
| `/api/admin/growth/offers` | GET, POST | list (+funnel metrics, rule health), create |
| `/api/admin/growth/offers/[id]` | PATCH, DELETE | edit (merged re-validation), delete (only with zero events — else archive) |
| `/api/admin/growth/segments` | GET, POST | list (incl. system), create custom |
| `/api/admin/growth/segments/[id]` | PATCH, DELETE | edit (system: copy/active only), delete (system → 409) |
| `/api/admin/growth/campaigns` | GET, POST | list, create (accepts `offerIds`) |
| `/api/admin/growth/campaigns/[id]` | PATCH | edit + status machine + membership sync |
| `/api/admin/growth/promotions` | GET, POST | promotions list / create (0.18.0) |
| `/api/admin/growth/promotions/[id]` | PATCH, DELETE | edit / delete (refused once redemptions exist) |
| `/api/admin/growth/essential` | GET | essential-offer oversight (reasons + served share) |
| `/api/admin/growth/attributions/reclaim` | POST | attribution recovery sweep (idempotent) |
| `/api/admin/growth/analytics` | GET | funnel metrics `?groupBy=offer\|campaign\|placement\|segment&from&to` |
| `/api/admin/growth/overview` | GET | 7-day totals, top offers, placement registry |
| `/api/admin/growth/preview` | POST | dry-run `{ placement, email?, limit?, offerId? }` — writes ZERO events |

Validation is fully server-side (`validation.ts`): slug format, type/status
enums, placement subset, product linkage (unknown SKU/plan → 400
`GROWTH_PRODUCT_MISSING`), internal CTA hrefs, rule-tree structure (depth ≤ 5,
≤ 30 conditions, operator checks), date ordering, cap bounds, the essential
gate (type + documented reason). Discount JSON on offers stays shape-checked
only and is NEVER applied by the serve path — real discounts live in the
promotion engine (finance-snapshotted, see the integration doc).

Campaign status machine: `DRAFT→SCHEDULED/ACTIVE/ARCHIVED`,
`SCHEDULED→ACTIVE/PAUSED/ARCHIVED`, `ACTIVE→PAUSED/COMPLETED/ARCHIVED`,
`PAUSED→ACTIVE/COMPLETED/ARCHIVED`, `COMPLETED→ARCHIVED`, `ARCHIVED` terminal.
Violations → 409 `GROWTH_CAMPAIGN_TRANSITION`. Activate/pause needs no deploy.

## Admin UI

`/admin/growth` — tabs: Overview (7-day funnel + top offers), Offers
(table + full editor + per-offer Preview with optional customer email +
rule-health badges), Segments (system + custom), Campaigns (status machine +
member offers + campaign-level cap override), Promotions (0.18.0 discount
engine), Essential (0.18.0 oversight: reasons + served share), Analytics
(group by offer/campaign/placement/segment with date range), Placements
(registry + phase map), Settings (defaults reference). English-only by
convention (all admin UI).

## Building & managing campaigns (how-to)

1. **Segments** — reuse the 13 system segments (free/paid users, high/low AI
   usage, without custom domain, expiring domains, past due, …) or create a
   custom one with RuleNode JSON, e.g.
   `{ "cond": { "field": "ai.utilizationPct", "op": "gte", "value": 70 } }`.
   Profile fields available to rules: `plan.*`, `subscriptionStatus`,
   `pastDueInvoices`, `sites.*`, `domains.*`, `ai.*`, `wallet.*`,
   `purchases.skus`, `accountAgeDays`, `marketingOptIn`, `context.*`
   (`context.domainExpiresInDays`, `context.domainName`, `context.siteId`,
   `context.placement`).
2. **Offer** — pick type + placements, link a real product (catalog SKU /
   plan slug / domain action), write fa/en copy + CTA, set priority (manual
   ordering) and caps. Leave it DRAFT.
3. **Preview** — dry-run against your own profile or a real customer email;
   shows served offers + every dropped candidate with its reason.
4. **Campaign** (optional) — group offers, set a campaign-wide frequency
   override and window, then transition `DRAFT → ACTIVE`.
5. **Activate** — flip the offer to `ACTIVE`. Pause/resume anytime; deleting
   is only possible before the first funnel event (history stays analyzable).
6. **Measure** — Analytics tab: eligible → served → impression → click →
   dismissed funnel per offer/campaign/placement/segment, CTR, dismissal
   rate, conversions + attributed revenue (conversions finalize when the
   attributed order is FULLY paid; full refunds revert them out of the
   metrics — see `docs/GROWTH-FINANCE-INTEGRATION.md`).

## Data model (prisma)

`GrowthOffer` (product linkage + targeting JSON + caps + `essentialReason`) ·
`GrowthSegment` (rule trees; system segments seeded) · `GrowthCampaign`
(status machine + frequency override) · `GrowthOfferState` (per-customer
counters + dismissal window) · `GrowthEvent` (funnel, idempotent
interactions) · `GrowthAttribution` (0.18.0 order-attribution bridge:
PENDING → ATTRIBUTED → REVERTED, unique per served event AND per order) ·
`GrowthPromotion` + `GrowthPromotionRedemption` (0.18.0 discount engine) ·
`GrowthAudit` (admin trail) · `User.marketingOptIn` (marketing opt-out;
essential notices ignore it) · `Setting.growthAttributionWindowHours`
(attribution claim window, default 72h).

Seed (`prisma/seed.ts`, create-only — never clobbers admin edits): 13 system
segments + 5 starter offers, all **DRAFT** — nothing is customer-visible
until an admin activates it (no forced marketing, spec §16). The seeded
renewal reminder ships with its documented `essentialReason`.

## Phases

- **Phase 1 (0.17.x)** — catalog, basic segmentation, eligibility rules,
  placement API, dashboard/domain/checkout/billing placements, frequency
  capping, impression/click tracking, admin management, audit.
- **Phase 2 (0.18.0, this release)** — attribution wired to Finance Core +
  domain orders (`growth=<eventId>` → claim → idempotent conversion → refund
  reversal, recovery sweep), promotion & discount engine (backend-applied,
  order/invoice snapshot, caps concurrency-safe), essential-offer control
  (type gate + documented reason + audit + oversight report), serve-time
  fail-closed rule validation, register-first-domain audience data repair.
- **Phase 3** — A/B testing infrastructure (event `variant` column ready),
  behavioral targeting, predictive ranking (swap `ranking.scoreOffer`),
  incremental revenue measurement, wizard placement, notification center +
  email placements, marketing consent UI, discount combination engine.

## Operations

- Rate limits: offers 120/min/user, events 240/min/user (`GROWTH_RATE_LIMITED`).
- Error codes: `GROWTH_*` map in `src/lib/api.ts` (400/404/409/429 family).
- All growth writes are Prisma-transactional where correctness matters
  (interaction + counter update in one tx); funnel analytics degrade to
  zero, never to wrong customer data.
- e2e: `npx tsx scripts/e2e-growth.mjs [baseUrl]` (self-cleaning: archives
  `e2e-*` offers at start/end).
- Event retention: `GrowthEvent` grows with traffic. The admin analytics scan
  is bounded at 50k events per request and reports `scanned` + `truncated` so
  incomplete windows are never mistaken for real zeros. Phase 2 ops should add
  a retention job (e.g. archive ELIGIBLE rows older than 90 days) — the
  `GrowthEvent_createdAt_idx` added by migration
  `20261231210000_growth_audit_hardening` keeps those scans cheap.
