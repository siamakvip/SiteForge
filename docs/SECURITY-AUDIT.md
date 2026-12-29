# Security Audit — SiteForge (2026-12-30)

Full audit of the platform security posture against the OWASP Top 10 (2021),
the OWASP ASVS-lite checklist and Node.js/Next.js deployment best practices.
Scope: commit series up to the 0.16.0 UI alignment release — auth, sessions,
API surface, file handling, payments, admin tooling, headers, dependencies.

## Executive summary

The platform has a **deliberate, layered security design** (documented in-code
since Phase 0): JWT sessions in httpOnly cookies, fail-fast secrets, DB-backed
suspension checks on every request, middleware CSRF origin rejection, MIME
allowlists with size caps on uploads, server-side payment verification, and a
417-test unit suite that includes dedicated security tests (CSRF, hardening,
secret masking, widget sanitization, prompt-injection guard).

**One real gap was found and fixed in this audit: the app sent no security
headers.** Everything else either passes or is a consciously accepted
trade-off with a documented roadmap item. Dependency audit findings all sit in
dev/build-time chains, not the production request path (triage below).

## Actions taken in this audit

| # | Action | Where |
|---|--------|-------|
| 1 | Added global security headers (nosniff, Referrer-Policy, X-Frame-Options SAMEORIGIN, Permissions-Policy, HSTS, CSP Report-Only) | `next.config.ts` |
| 2 | Guard in the deploy script: removes a stray Plesk `index.html` from `public/` that otherwise shadows the app (incident 2026-12-30 on burya.ir) | `scripts/deploy.sh` step 4 |
| 3 | Version display regression: version literals had drifted in three places; package.json is now the single source, guarded by tests | `src/lib/build-identity.ts`, `tests/unit/build-identity.test.ts` |

## Checklist (OWASP-mapped)

### A01 — Broken Access Control — PASS

- **Session model**: HS256 JWT (jose) in an httpOnly, SameSite=Lax cookie,
  `secure` in production, 7-day expiry. Signed with `AUTH_SECRET`
  (`src/lib/auth.ts`, `src/lib/auth-secret.ts`).
- **Fail-fast secret**: missing/short `AUTH_SECRET` hard-errors in production;
  no silent fallback since the hardening pass (`src/lib/auth-secret.ts`).
  The old hardcoded fallback was removed in that pass (tested).
- **Page guards**: `requirePageUser` re-reads the user from the DB on every
  page — suspension and deletion take effect immediately, not after JWT
  expiry. `requirePageAdmin` chains role check.
- **API guards**: of 66 API routes, 10 are public **by design**; each was
  individually reviewed:
  - `auth/login|logout|register` — create/destroy sessions; login is
    rate-limited (10/5min/IP) and returns generic "Invalid email or
    password" (no user enumeration); register is throttled (5/10min/IP in
    production) and enforces ≥8-char passwords; bcrypt cost 10.
  - `billing/callback` — **verifies the payment server-side** against the
    gateway's verify endpoint before any state change; the callback itself
    carries no forgeable state (authority → verify → outcome).
  - `media/[id]` — serves READY assets only, ids are unguessable cuids,
    bytes are immutable under an id; documented in-code (scenario S4).
  - `public/contact|newsletter|track`, `report` — all rate-limited.
  - `templates` — read-only public catalog data.
- **Ownership**: all `/api/sites/[id]/*` routes resolve the site through the
  user-scoped access layer (`src/modules/identity/site-access.ts`); covered
  by `csrf-session` / `management` unit tests.
- **Admin surface**: every admin page uses `requirePageAdmin`, every admin
  API route `requireApiAdmin` (grep-verified across `src/app/api/admin/*`).

### A02 — Cryptographic Failures — PASS

- bcrypt (cost 10) for passwords; HS256 session JWTs with a ≥16-char secret
  enforced in production; `.env` locked to 600 by the deploy script; app tree
  traverse-only (711) so only `public/` is web-readable; secrets never logged
  (`secret-mask` module + dedicated unit test).

### A03 — Injection — PASS (with notes)

- **SQL**: Prisma parameterizes everything; the only raw SQL is the PG
  transfer script (admin tooling, not web-reachable).
- **XSS from generated sites**: the widget/slot pipeline sanitizes agent- and
  user-provided HTML (`src/modules/bundle/sanitize.ts` + `sloplint.ts`;
  `widgets` / `sanitize-spec` / `ui-copy-guard` tests cover injection
  neutralization — unknown slots neutralized, name/id mismatches rejected,
  widget styles joined safely, scripts made executable only after sanitize).
- **Prompt injection (support AI)**: guarded by `src/modules/support/guard.ts`
  (dedicated tests) and the locale guard in the AI gateway.
- **Note (accepted)**: `validate.ts` is intentionally minimal (email shape);
  deeper per-field validation lives in each module with typed inputs. Keep
  new inputs validated at module boundaries.

### A04/A05 — Design & Configuration — PASS after fix

- **FIXED — no security headers** (Medium): until now no `X-Content-Type-Options`,
  `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, HSTS or CSP was
  sent. Now set globally from `next.config.ts` (see header table below).
  CSP ships **Report-Only** first so it cannot break anything; tightening
  with nonces is roadmap SEC-8.
- **Stray-file shadowing** (Medium, process): the 2026-12-30 outage — a Plesk
  placeholder `index.html` inside the Document Root shadowed the whole app.
  The deploy script now removes any `public/index.html` on every deploy; the
  repo itself contains no static `index.html` (verified via `git ls-files`).
- Passenger startup file, Plesk layout (app root 711, docroot = `public/`
  inside it) match the documented threat model in `docs/DEPLOYMENT.md`.

### A07 — Identification & Authentication — PASS (with roadmap note)

- Sessions: 7-day JWT; **suspension checked per request** against the DB, so
  banning a user is effective immediately even though the token itself stays
  technically valid until expiry.
- **Roadmap SEC-9 (frozen — needs product approval)**: server-side session
  revocation table (logout-everywhere, instant token invalidation). The
  stateless-JWT trade-off is documented in `user-service.ts`
  (`changePassword` does not revoke other sessions).

### A08 — Software & Data Integrity — PASS after triage

- `npm audit` (2026-12-30): 6 findings (1 moderate, 5 high) — **all in
  dev/build-time dependency chains, none in the production request path**:
  | Package | Chain | Exposure | Triage |
  |---|---|---|---|
  | `effect` (ReDoS) | `prisma` CLI → `@prisma/config` | dev tooling only | Accept; Prisma 8 upgrade is breaking (roadmap) |
  | `mysql2` (SQLi) | `prisma` optional peer | **unused** — app is PostgreSQL | Accept; never installed into runtime path |
  | `postcss` ×4 | bundled inside `next` | build-time CSS processing | Accept; fix lands with the next controlled Next upgrade |
- `npm ci` + `allowScripts` approval list (npm ≥ 11.5) in `package.json` —
  dependency install scripts are explicitly allowlisted, nothing runs
  unapproved.

### A09 — Logging & Monitoring — PASS

- Structured JSON logs under `log/` (`LOG_FORMAT` in production), secret
  masking module, admin system-update streams a live log with ring buffer.
  Alerting on `"level":"error"` documented in DEPLOYMENT.md.

### A10 — SSRF — PASS

- Outbound fetches: payment gateway (fixed base URL from settings, admin-set),
  media generation providers, system-updater git calls. No endpoint accepts an
  arbitrary URL from users and fetches it. Uploads are stored bytes, never
  re-fetched from user-supplied URLs.

## Security headers now sent (from `next.config.ts`)

| Header | Value | Note |
|---|---|---|
| X-Content-Type-Options | `nosniff` | blocks MIME sniffing |
| Referrer-Policy | `strict-origin-when-cross-origin` | |
| X-Frame-Options | `SAMEORIGIN` | editor canvas frames `/preview` same-origin — still works |
| Permissions-Policy | `camera=(), microphone=(), geolocation=(), payment=()` | |
| Strict-Transport-Security | `max-age=31536000` | no `includeSubDomains` by design (customer-site subdomains); ignored on plain HTTP |
| Content-Security-Policy-Report-Only | baseline policy incl. font CDNs | zero functional risk; collect violations → tighten (SEC-8) |

## Roadmap (ordered, not yet scheduled)

1. **SEC-8 — Strict CSP with nonces**: after Report-Only data collection,
   switch to enforcing mode with per-request nonces; drop `unsafe-eval` if
   feasible.
2. **SEC-9 — Server-side session revocation** *(frozen — product decision)*:
   revocation table for logout-everywhere / instant invalidation; also gives
   password-change session invalidation.
3. **SEC-10 — Distributed rate limiting**: move the in-process limiter to
   Redis (or Vercel KV / Upstash) when the platform runs more than one
   instance or moves to serverless.
4. **SEC-11 — Dependency upgrades in controlled milestones**: Next upgrade
   (brings fixed postcss), Prisma 8 (drops vulnerable `effect`/`mysql2`
   chains). Both are breaking changes — schedule, don't rush.
5. **SEC-12 — Email verification + password reset flow**: currently absent
   (admin can reset passwords via CLI); needed before public launch.
6. **SEC-13 — 2FA/TOTP for admin accounts**: cheap, high value for the admin
   surface; required before aggressive growth.
7. **SEC-14 — Backup & restore drill**: `pg_dump` + `storage/` are documented
   as the backup set; schedule an actual restore rehearsal.

## Evidence

- Unit suite at audit time: **417/417 passing**, including security-focused
  suites: `csrf-session`, `hotfix-hardening`, `secret-mask`, `sanitize-spec`,
  `widgets`, `support-guard`, `support-quota`, `ui-copy-guard`,
  `locale-guard`.
- API surface reviewed: 66 routes; 10 public-by-design, each individually
  reviewed above; admin/user split grep-verified.
- `npm audit` full triage above (dev/build chains only).
- Headers verified by `npm run build` + response inspection after the change.
