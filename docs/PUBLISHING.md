# Operations Runbook — Publishing, Domains, Payments & Analytics (Phase 4)

Phase 4 turns SiteForge into a product: owners publish sites, connect
domains, pay through a real gateway and see visitor stats. This page is the
operational manual for everything "going live". Stability/manual of the job
queue lives in [RUNBOOK.md](RUNBOOK.md).

## 1. Environment variables

| Variable | Who reads it | Effect when missing |
|---|---|---|
| `PLATFORM_ROOT_HOST` | middleware, sitemap/robots, publish page | Path-mode URLs only (`/s/{slug}`); subdomain hosting disabled. Set to the bare platform domain, e.g. `burya.ir`. |
| `PUBLIC_BASE_URL` | payments (`startCheckout` callback URL), OG image URLs, sitemap origins (fallback: request headers) | Zarinpal checkout fails with `PAYMENT_NOT_CONFIGURED` (the gateway must be told where to call back — we never guess). OG/canonical fall back to request headers. |

## 2. The three hosting surfaces

| Surface | URL shape | Needs |
|---|---|---|
| Path mode *(always works)* | `https://platform.tld/s/{publicSlug}` | nothing |
| Platform subdomain | `https://{publicSlug}.{platform.tld}` | `PLATFORM_ROOT_HOST` + wildcard DNS `*.platform.tld` → server + wildcard certificate |
| Custom domain | `https://customer-domain.com` | TXT verification (below) + DNS pointing at the server + per-host SSL |

- `publicSlug` is assigned once, on first publish, and is globally unique and
  DNS-safe (non-ASCII slugs get an ASCII fallback — Persian slugs stay valid
  for path URLs).
- Middleware rewrites any non-platform host to `/site-bridge/…`, which
  resolves the host via `SiteDomain` (custom domains) or `Site.publicSlug`
  (subdomains). Only VERIFIED domains of PUBLISHED, non-deleted sites resolve.
- A published site always serves its last committed spec — a rebuild that is
  RUNNING does not take the site down (spec swaps only at commit).

## 3. Custom domains (owner flow → ops flow)

1. Owner adds the domain on **Dashboard → site → Publish** (max 3 per site);
   we create a `PENDING` SiteDomain row with a one-time token.
2. Owner creates the DNS record shown in the UI:
   `TXT  _siteforge.<domain>  "sf-verify <token>"` and clicks **Verify** —
   a pure read-only `dns.resolveTxt` lookup (we never write DNS).
3. After VERIFIED, the owner points an `A`/`CNAME` record at the server.
4. **Ops (Plesk):** create the domain/subdomain in Plesk → issue Let's Encrypt
   certificate (for platform subdomains: one wildcard `*.platform.tld` cert)
   → set the document root to proxy to the Next.js app, same as the platform
   host (see docs/DEPLOYMENT.md). DNS + SSL are the only manual ops steps;
   routing itself is automatic via the bridge.

## 4. SEO surfaces (dynamic, no build step)

- `sitemap.xml` — platform host: every published site's `/s/{publicSlug}`
  (cap 5000) + platform pages; site hosts: that site's own pages.
- `robots.txt` — platform host: `Allow: /` with `Disallow` for
  `/dashboard`, `/admin`, `/preview`, `/api`, `/site-bridge`, `/suspended`;
  site hosts: fully open.
- Per-page `<title>`/description/OG/canonical come from the spec's `seo`
  fields (Phase 1 metas) with sensible brand fallbacks; hero media asset is
  the OG image when present.
- Note: the static `public/robots.txt` was removed — the dynamic route owns
  these paths. If you recreate a static file it wins and subdomain sitemaps
  break.

## 5. Payments

Provider switch lives in **Admin → Settings → Payments** (same settings row
as AI/images; `PUT /api/admin/settings` accepts `paymentProvider`,
`zarinpalMerchantId`, `zarinpalSandbox`, `rialPerUsd`).

- `mock` — instant fake activation (dev/e2e). Never in production.
- `zarinpal` — Iranian gateway, v4 REST (`payment/request.json` → StartPay →
  callback → `payment/verify.json`). Requires `zarinpalMerchantId`,
  `rialPerUsd` and `PUBLIC_BASE_URL`; anything missing → checkout fails with
  `PAYMENT_NOT_CONFIGURED` **instead of guessing a rate**. Amounts:
  `round((priceUsdCents/100) × rialPerUsd)` IRR. Verify accepts codes
  100 (verified) and 101 (already verified — double callback safe).
- Sandbox toggle → `sandbox.zarinpal.com`; test with sandbox credentials
  first, then switch off for live.
- Callback: `GET /api/billing/callback?Authority=…&Status=OK|NOK` — the
  browser is redirected to the dashboard with a success/failure flag; the
  actual activation happens in `verifyCallback` (idempotent).
- Cancel: owner-initiated (`POST /api/billing/cancel`) sets the subscription
  to `CANCELED`; renewal = a new purchase. Payment rows keep provider refs
  (`providerRef` = authority, `receiptRef` = refId) for reconciliation.

## 6. Analytics

- First-party beacons only: `POST /api/public/track` from public pages
  (`TrackView`), one `PageView` row per view. Never recorded: previews,
  dashboard views, unpublished/unknown sites.
- Stored: page path (≤300 chars), referrer **host** only, serving host. No
  visitor IPs, no cookies — see /legal/privacy.
- Owner page: **Dashboard → site → Analytics** (`/dashboard/sites/{id}/analytics`,
  7/14/30-day windows; JS aggregation over the window — fine at MVP volume;
  revisit with SQL rollups if a site exceeds ~50k views/month).
- Optional Umami rollup (admin settings) is injected additively into public
  pages.

## 7. Abuse handling (legal safety net for public hosting)

- Anyone can report a published site: the report form on public pages
  (`POST /api/report`) or the public contact route; reports queue in
  **Admin → Reports**.
- Admin actions: **unpublish** the site (owner keeps editing rights) or
  suspend the user. Unpublishing is allowed in any non-deleted state — the
  abuse queue relies on it (publish guard applies to publishing, not
  unpublishing).
- TOS/Privacy live at `/legal/terms` and `/legal/privacy` (bilingual), linked
  from the platform footer.

## 8. Acceptance mapping (roadmap Phase 4)

| Acceptance | Where |
|---|---|
| 1. Owner publish → public URL without login; preview stays gated | `smoke:phase4` section A |
| 2. sitemap/robots/OG per page | `smoke:phase4` section B + SEO tools on the live host |
| 3. Custom domain verified + served | `smoke:phase4` section D (verify logic) + real DNS/SSL ops (section 3 above) |
| 4. Real payment cycle | `smoke:phase4` section E (mock + not-configured guard); sandbox gateway test with real credentials |
| 5. S1→S5 without team help | manual: register → wizard → build → publish (Persian checklist) |
| 6. Publish guard | `smoke:phase4` — non-READY refused with `SITE_NOT_READY` |

## 9. SEO v2 (roadmap V3)

Layer 2 of public SEO on top of the Phase-4 basics (per-page
title/description/canonical/OG, host-aware `sitemap.xml` + `robots.txt`):

- **Twitter cards** — every public page emits `twitter:card`
  (`summary_large_image` when a hero image exists, `summary` otherwise) plus
  `twitter:title/description/images`, derived from the same data as OG.
- **OG extras** — `og:site_name` (brand name) and `og:locale` (`fa_IR`/`en_US`)
  per page.
- **JSON-LD structured data** (pure builders in `src/modules/publish/seo-v2.ts`,
  rendered by `PublicSiteView` on all three hosting surfaces):
  - `WebSite` + `Organization` (with brand logo resolved from its `sf-media`
    ref) on the home page;
  - `BreadcrumbList` (Home → current page) on every page;
  - `FAQPage` wherever a page carries a `faq` section with real `{q, a}` pairs.
- **Sitemap lastmod** — site-host sitemaps stamp the site's `updatedAt`
  (falling back to `publishedAt`) on every URL; the platform sitemap already
  stamped `publishedAt`.

Acceptance: view-source on a published page shows the `application/ld+json`
blocks; Google Rich Results Test accepts the FAQ/Breadcrumb markup; the
sitemap carries `<lastmod>`; social debuggers (Twitter/X card validator,
Facebook Sharing Debugger) read title/description/image/locale.
