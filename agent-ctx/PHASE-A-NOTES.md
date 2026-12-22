# SiteForge — Phase A Notes (Task 1-2)

## What was built
Foundation of the SiteForge SaaS platform, self-contained in `/home/z/my-project/siteforge`:
Next.js 15 (App Router) + TypeScript strict + Tailwind CSS 4 + Prisma/SQLite,
custom JWT session auth, full EN/FA bilingual UI with RTL, dark Linear/Vercel-style
design system, dashboard, admin panel, mock billing, and the DB schema contract
for all later phases.

## Env setup decisions
- **SQLite** (`prisma/dev.db`) via `DATABASE_URL="file:./dev.db"` in `.env`
  (Prisma resolves relative to the schema dir). To switch to PostgreSQL later:
  change `provider = "sqlite"` → `"postgresql"` in `prisma/schema.prisma` and set
  a postgres DSN. All "enum" columns are `String` with allowed-value comments
  (SQLite has no Prisma enums) — normalize to real enums during the provider switch.
  JSON payloads are `String` columns (`specJson`, `featuresJson`, `phasesJson`,
  `resultJson`, `diffJson`).
- **Sandbox env guard**: the sandbox exports `DATABASE_URL=file:/home/z/my-project/db/custom.db`
  (parent project) into every shell. `src/lib/db.ts` overrides that specific
  foreign URL back to `file:./dev.db` at runtime; CLI commands need an explicit
  `DATABASE_URL="file:./dev.db"` prefix (already how they were run here).
- Fonts via CDN `<link>` (Google Inter + jsdelivr Vazirmatn) — no `next/font/google`,
  so no build-time font fetch. Root layout is `force-dynamic` (reads cookie +
  Setting singleton for Umami injection).
- Auth: `bcryptjs` (v3, bundled types) + `jose` HS256 JWT in httpOnly cookie
  `sf_session` (7d). Middleware (edge, `/dashboard/*`, `/admin/*`) verifies the
  JWT and ADMIN role; suspended users are caught server-side → `/suspended`.
- No BullMQ/Redis; no dev server started here (parent process runs it). Dev
  script is `next dev -p 3000`.

## Seed credentials (prisma/seed.ts → `npx tsx prisma/seed.ts`)
- Admin: `admin@siteforge.dev` / `Admin1234!` (role ADMIN)
- Demo:  `demo@siteforge.dev`  / `Demo1234!`  (USER, active Starter subscription,
  2 sample sites: "Aurora Landing" READY+published, "Journal Blog" DRAFT)
- Plans: Free $0 / 50k tokens / 1 site; Starter $19 / 300k / 3 sites (popular);
  Pro $49 / 1M / 10 sites. `featuresJson` holds `feat.*` dictionary keys that the
  UI translates via the dictionaries.
- Setting singleton row `id="system"` (all fields null/default, mockPayment=true).
- 6 Showcase entries with CSS gradients + placeholder specJson
  (`{brand:{name,tagline},locale,note:"placeholder"}`).

## Module structure (contract)
```
src/modules/identity/   auth-service.ts (registerUser, loginUser), user-service.ts
                        (updateProfile, changePassword, listUsers, setUserSuspended,
                         setUserRole, getUserDetail)
src/modules/billing/    billing-service.ts (listPlans, getPlanBySlug,
                        getCurrentSubscription, mockCheckout — PAID Payment +
                        ACTIVE Subscription in a transaction)
src/modules/analytics/  usage.ts (getUserMonthUsage, getAdminDailyUsage,
                        getAdminMonthTokens), health.ts (runHealthChecks)
src/modules/ai-gateway/ config.ts (SiteSpec/BuildPhase types, getSystemSettings,
                        updateSystemSettings, callAiGateway placeholder)
src/lib/                db.ts, auth.ts, api.ts, utils.ts, validate.ts
```
Route handlers/pages are thin and call these services.

## Key helper names for Phase B
- `src/lib/auth.ts`: `createSession(user)`, `getSession()`, `destroySession()`,
  `requirePageUser()` (redirects), `requirePageAdmin()`, `requireApiUser()`,
  `requireApiAdmin()` (return `{ok:true,user} | {ok:false,response}`).
- `src/i18n/index.ts`: `getLocale()`, `getT()` → `{ locale, dir, t(key) }`
  (server components). `src/i18n/client.ts`: `makeT(locale)` for client comps
  (pass `locale` prop from server parent). Dictionaries: `src/i18n/en.ts` (source
  of truth, exports `TranslationKey`, `statusKey()`, `subKey()`), `src/i18n/fa.ts`.
  Locale cookie: `sf_locale` (`en` default). `<html dir>` flips automatically.
- `src/lib/db.ts`: `db` Prisma client singleton.
- `src/lib/api.ts`: `ok(data, status)`, `bad(message, status)`.

## Setting singleton spec (read via `getSystemSettings()`)
`{ id: "system", aiBaseUrl?, aiApiKey?, aiModel?, aiMaxTokensPerJob=200000,
umamiUrl?, umamiSiteId?, mockPayment=true, updatedAt }`. Admin UI at
`/admin/settings` (GET/PUT `/api/admin/settings`). When `umamiUrl` is set the
root layout injects the Umami script.

## Deviations / notes
- Admin panel is English-only (permitted); everything public + dashboard chrome
  is fully bilingual EN/FA with RTL.
- `Site.previewToken` is `@unique @default(cuid())`; `Site` has
  `@@unique([ownerId, slug])`.
- Preview button on READY sites renders as a disabled placeholder (link target
  arrives with the runtime engine phase).
- Server-side validation error strings from APIs are English; client-side
  validation covers the common cases in the active language.
- `SessionPayload.role` is baked into the JWT: role changes (promote/demote)
  require the user to re-login for middleware to see the new role.
- Suspended users get HTTP 403 from API guards and a redirect to `/suspended`
  on pages.

## Known TODOs for Phase B
1. AI gateway implementation (planning → build pipeline), BuildJob orchestration
   in-process, phasesJson writer; `callAiGateway()` is a placeholder.
2. Intake wizard (`/dashboard/sites/new`), site creation flow (Site.status:
   DRAFT→PLANNING→BUILDING→READY), `specJson` writer.
3. Preview runtime engine `/p/[previewToken]` + rendering from specJson.
4. Revision chat → ChangePlan rows (model already exists, unused).
5. Quota enforcement: pause AI jobs when `getUserMonthUsage().totalTokens > quota`
   (AiCall rows must be written per gateway call with purpose/model/provider).
6. Showcase "Use as starting point" wiring (badge currently disabled).
7. Real payment gateway behind `mockPayment=false`.
8. Custom domain flow (`domainMode`/`customDomain` + SSL) — model exists, unused.
9. Optional: regenerate JWTs on role change; session revocation list.
10. Rate limiting / abuse protection on auth + checkout endpoints.

## Verification results (all pass)
- `npm install` ✓ (npm 11, Node v24.23.0)
- `npx prisma db push` ✓ → `prisma/dev.db`
- `npx tsx prisma/seed.ts` ✓
- `npx tsc --noEmit` ✓ (0 errors)
- `next build` ✓ (all 30 routes, middleware 39.2 kB, no font build fetch)
- Smoke tests (prod server on :3100, killed afterwards): public pages 200,
  login/register APIs, role-based redirects (middleware), USER blocked from
  /admin (307), dashboard pages 200 for demo, mock checkout creates PAID payment
  + ACTIVE subscription, admin users API OK, `/admin/health` 200, fa cookie
  renders `<html lang="fa" dir="rtl">` + Persian copy.

---

# PHASE B — AI pipeline, runtime engine, revision chat (Task 3-4-5)

## What was built
The full AI website pipeline, working end-to-end with ZERO AI keys (deterministic
mock generators) and automatically switching to an OpenAI-compatible API when
`aiBaseUrl`+`aiApiKey`+`aiModel` are set in `/admin/settings`:

1. **AI gateway** `src/modules/ai-gateway/` — `chat({userId, siteId, purpose,
   messages, maxTokens, jsonMode, mockInput})` is the single entry point.
   Quota check → real API or mock → AiCall ledger row. Purpose helpers:
   `gatewayPlan`, `gatewayRevision`, `gatewayExtend`, `gatewayBuildEnrich`.
   Real-API output is validated by `sanitizeSpec`/`sanitizeDiff`; on parse
   failure it falls back to the mock. Mock token estimate = chars/4.
2. **Mock generators** `src/modules/ai-gateway/mock/`:
   - `generate-site-spec.ts` — deterministic per-businessType templates
     (restaurant/cafe/portfolio/agency/saas/store/clinic/education/gym/
     real-estate/blog/generic) with realistic multi-sentence EN+FA copy,
     per-type palettes, no external images (gradients/SVG only). Exports
     `Intake` type + `hashStr`.
   - `plan-revision.ts` — keyword intents (EN+FA) → ChangePlan ops.
   - `plan-content-type.ts` — parses "Add a Courses post type with instructor,
     price and syllabus fields" into contentType + fields + sample items +
     content-list page + nav link.
3. **Quota** `quota.ts` — month usage (AiCall in+out for userId) vs active-plan
   `agentTokenQuota` (Free 50k / Starter 300k / Pro 1M). Exceeded →
   `QuotaExceededError` → `errorResponse()` maps to HTTP 402
   `{code:"QUOTA_EXCEEDED", used, quota}`; UI shows upgrade card →
   `/dashboard/billing`.
4. **Build pipeline** `src/modules/builder/runner.ts` — `enqueueBuild()`
   creates BuildJob QUEUED, sets site BUILDING, then fire-and-forget async.
   Phases exactly `analyze, schema, content, assemble` (phasesJson), mock
   0.8–1.5s per phase, concurrency guard (BUILD_IN_PROGRESS), failure → job
   FAILED + site FAILED. Poll endpoint `GET /api/sites/[id]/job`.
5. **Runtime engine** `src/modules/runtime-engine/` — renders specJson at
   `/preview/[ownerId]/[slug]` (+ `/[page]`). One component per section type
   (14 types in `sections/`), nav+footer chrome (`site-chrome.tsx`), CSS custom
   props from brand.colors, font mapping (modern/elegant/classic, Vazirmatn for
   fa), RTL via dir attr, gradient placeholders for images. Access: owner/admin
   always; `?key={previewToken}`; public when published; else branded 404.
   BUILDING/DRAFT/PLANNING owners are redirected to the right dashboard page;
   FAILED shows a friendly error + Retry build button.
6. **Intake wizard** `/dashboard/new` (5 steps: domain → business → style w/
   showcase picker → files → review) → `POST /api/wizard/plan` creates the Site
   (PLANNING) and stores specJson. Plan page
   `/dashboard/sites/[id]/plan`: sitemap tree, palette, "Looks good — build it" /
   Regenerate (`POST /api/sites/[id]/replan`, costs quota) / Cancel (deletes).
7. **Revision chat** — floating sparkle button on preview (owner/admin only),
   slide-over panel (`src/components/chat-panel.tsx`), bilingual labels follow
   the USER's `sf_locale`. `POST /api/sites/[id]/chat` → Message(user) +
   Message(assistant) + ChangePlan(PENDING). Mandatory confirm gate: Apply
   (`POST .../plans/[planId]/apply` → `applyOps()` in `builder/diff.ts`, site
   stays READY, instant JSON edit, router.refresh) / Discard (→ REJECTED).
   One PENDING plan per site; new chats get 409 while one is pending.
8. **Post-type extension** — "Extend site" modal in chat header →
   `POST /api/sites/[id]/extend` → plan with addContentType + addSection
   (content-list) + nav link. Content manager `/dashboard/sites/[id]/content`
   (tabs per contentType, schema-driven table + modal editor) →
   `PUT /api/sites/[id]/content`.
9. **Files** — `POST/GET/DELETE /api/uploads` stores under `storage/uploads/`
   (outside public/); filenames ride into the plan call via `intake.fileNames`.
10. **Admin** — new `/admin/jobs` (BuildJob table w/ phases + auto-refresh);
    health page checks real AI config; usage page reads AiCall aggregates;
    admin sites table has preview links.
11. **Seed addition** — demo user gets "Aurora Café" (cafe, en, READY,
    published, `previewToken="sf-demo-preview-aurora-cafe"`) generated by the
    mock generator; seed is idempotent (upsert by previewToken).

## Contracts
- **SiteSpec + ops**: full contract documented in `agent-ctx/SITESPEC.md`
  (canonical types in `src/modules/ai-gateway/spec.ts`; `sanitizeSpec()` is the
  validation boundary).
- **AiCall.purpose**: exactly `plan` | `build` | `chat` | `extend`.
- **ChangePlanDiff**: `{summary, ops[]}`; op types exactly `setBrandColor`,
  `setTheme`, `rewriteSectionText`, `addSection`, `updateContact`,
  `addContentType` (validated by `sanitizeDiff`, applied by `applyOps`).
- **Site.status flow**: DRAFT→PLANNING (plan generated)→BUILDING→READY|FAILED.

## Route map (new in Phase B)
- Pages: `/dashboard/new`, `/dashboard/sites/[id]/plan`,
  `/dashboard/sites/[id]/building`, `/dashboard/sites/[id]/content`,
  `/preview/[ownerId]/[slug]`, `/preview/[ownerId]/[slug]/[page]`,
  `/admin/jobs`.
- APIs: `/api/wizard/plan`, `/api/uploads` (GET/POST/DELETE),
  `/api/sites/[id]` (DELETE), `/api/sites/[id]/build` (POST),
  `/api/sites/[id]/job` (GET), `/api/sites/[id]/replan` (POST),
  `/api/sites/[id]/chat` (POST), `/api/sites/[id]/extend` (POST),
  `/api/sites/[id]/content` (PUT),
  `/api/sites/[id]/plans/[planId]/apply|discard` (POST).
- Module files: `ai-gateway/{index,config,quota,spec,prompts}.ts`,
  `ai-gateway/mock/{generate-site-spec,plan-revision,plan-content-type}.ts`,
  `builder/{runner,site-service,diff}.ts`,
  `runtime-engine/{renderer,preview-view,site-chrome,helpers}.tsx|ts` +
  `runtime-engine/sections/*` (14 sections + icons + index),
  components `wizard.tsx`, `chat-panel.tsx`, `building-progress.tsx`,
  `plan-actions.tsx`, `content-manager.tsx`, `retry-build-button.tsx`.

## Deviations / notes
- Preview URL is `/preview/{ownerId}/{slug}` (task requirement) — NOT the
  `/p/[previewToken]` shape floated in the Phase A TODO list. previewToken is
  used as the `?key=` share secret.
- Build jobs run in-process (fire-and-forget promise), no BullMQ — a server
  restart mid-build leaves a stuck RUNNING job; `/admin/jobs` exposes it.
- `addSection` with `content-list` throws inside applyOps if the referenced
  contentType doesn't exist, so a plan can never dangle.
- Real-API path sends `response_format: {type:"json_object"}` when jsonMode;
  prompts live in `ai-gateway/prompts.ts` (same JSON shapes as the mocks).
- `scripts-tmp/smoke.mts` is the reusable end-to-end smoke script
  (BASE=http://localhost:3100, temp server only).
- Only remaining lint warning is the pre-existing Phase A CDN-font warning.

## Verification (Phase B, all pass)
- `npx tsc --noEmit` → 0 errors.
- `DATABASE_URL="file:./dev.db" npx prisma db push` ✓ (no schema changes vs A).
- `npx tsx prisma/seed.ts` ✓ — Aurora Café READY+published with 4 KB specJson.
- `npm run build` ✓ (Compiled successfully; 48 routes incl. preview + admin/jobs).
- Smoke test (prod server :3100, killed afterwards): **29/29 checks passed** —
  register → wizard plan (quota usage in response) → build → job DONE with
  exactly `analyze,schema,content,assemble` → preview `?key=` 200 w/ hero text,
  stranger w/o key 404 → chat → plan PENDING → second chat 409 → apply →
  specJson changed, site stays READY → extend → apply → contentType `courses`
  + nav link + courses page w/ content-list → extended page 200 → Free plan +
  >50k fake AiCall → chat 402 `QUOTA_EXCEEDED` → `/admin/jobs` 200 (admin) →
  non-owner chat 404. Demo preview `/preview/{demoId}/aurora-cafe` 200.

## TODOs for later phases
1. Real uploaded-file parsing (contents into the plan prompt; filenames pass
   through today).
2. BullMQ/Redis build worker + job recovery on boot (stale RUNNING jobs).
3. Real payment gateway behind `mockPayment=false`; Stripe webhooks.
4. Custom components sandbox (user-supplied section types beyond the 14).
5. Custom domain flow (domainMode=CUSTOM + SSL provisioning; model ready).
6. Publish/unpublish UI toggle in the dashboard (DB flag works, button TODO).
7. Real-time job progress via socket.io instead of polling.

---

# POST-ALPHA HARDENING (Task 6-b)

## What was built

### 1. Account self-service in /dashboard/settings (bilingual EN/FA, RTL-safe)
- **Email change**: "Change email" button next to the (disabled) email field opens an
  inline form (new email + current password) → `PATCH /api/user/profile` with
  `{ email, currentPassword }`. New service fn `updateEmail()` in
  `src/modules/identity/user-service.ts`: bcrypt-verifies the current password,
  lowercases+trims the email (matches register/login normalization — stored lowercase,
  so the `@unique` lookup IS the case-insensitive check), rejects duplicates with
  `EMAIL_TAKEN`. **Session handling**: the JWT payload embeds `email`
  (`SessionPayload` in `src/lib/auth.ts`), so after a successful change the route
  re-issues the session cookie via `createSession(user)` — the current session stays
  valid, no re-login (toast says exactly that: `set.emailSaved`).
  Error codes returned as JSON `{error, code}`: `WRONG_PASSWORD` (400),
  `EMAIL_TAKEN` (409), `EMAIL_INVALID` (400), `PASSWORD_REQUIRED` (400).
- **Password change** (pre-existing) polished: added a "Confirm new password" field
  (client-side mismatch check, `set.pwMismatch`), server responses now carry
  `code: "WRONG_PASSWORD"` so the UI shows the right bilingual message instead of
  treating every 400 as "wrong password". `src/lib/api.ts` `bad()` gained an optional
  `code` param (backward compatible).
- New dictionary keys in BOTH `src/i18n/en.ts` + `fa.ts` (mirrored, tsc-enforced):
  `set.confirmPw, set.pwMismatch, set.changeEmail, set.newEmail, set.emailPwDesc,
  set.emailSave, set.emailSaved, set.emailTaken, set.emailInvalid`.

### 2. Admin self-protection (server-side, in the identity module service)
`setUserSuspended(userId, suspended, callerId)` and `setUserRole(userId, role, callerId)`
now take the caller id and enforce (before any DB write):
- `CANNOT_MODIFY_SELF` (400): an admin can never suspend/unsuspend or change the role
  of their own account.
- `LAST_ACTIVE_ADMIN` (400): suspending an admin or demoting one to USER is blocked
  when no OTHER active admin would remain (`count(role=ADMIN, suspended=false,
  id != target)`). Note: via the HTTP API this guard is defense-in-depth — a caller
  must be an active admin and can never target themselves, so demoting/suspending
  another admin always leaves at least the caller active; the guard protects future
  code paths/direct service use (verified at service level).
- There is NO user DELETE action in `/api/admin/users` (GET/PATCH only), so no delete
  guard was needed; if one is added it must call the same `assertNotSelfAndNotLastAdmin`.
- UI: `/admin/users` page passes `currentUserId` (from `requirePageAdmin()`) into
  `AdminUsersPanel`; the logged-in admin's own row shows a green **"This is you"**
  badge and replaces suspend/role buttons with "Self-actions are blocked server-side".
  Server remains the source of truth (curl with the admin cookie still gets 400).

### 3. In-app system updater (SSH-less, for Plesk)
- **Module**: `src/modules/admin/system-update.ts`. `UPDATE_BRANCH = "dev"` constant
  at the top. `getUpdateStatus()` → `git rev-parse --short HEAD` + `git fetch origin
  dev` + `rev-parse --short origin/dev` → `{currentCommit, remoteCommit, upToDate,
  fetchError, job}`. `startUpdate()` rejects with `UPDATE_IN_PROGRESS` while a job is
  QUEUED/RUNNING, then runs fire-and-forget: `git pull --ff-only origin dev` →
  `npm ci` → `npx prisma db push` → `npm run build` → `bash -c "mkdir -p tmp && touch
  tmp/restart.txt"` (Passenger restart signal; harmless locally). Step stdout/stderr
  stream into a ring buffer (cap 500 lines). Timeouts: 3 min/step, 8 min for the
  build step, 10 min overall. Status is module-level in-memory only
  (single-process app; resets on restart). `getJobSnapshot()` → `{job, log}`.
- **Routes** (admin-guarded, thin): `GET/POST /api/admin/system/update`
  (status / start; concurrent POST → 409), `GET /api/admin/system/update/log`
  (polling: job + log lines).
- **Page** `/admin/system` (English-only, admin layout): status card with short
  hashes + Up to date/Update available badge, "Check for updates", "Update now"
  behind a confirm dialog (warns the app restarts when done), step list with live
  statuses, dark terminal-style log viewer polling `/log` every 2s while active
  (monospace, auto-scroll), final DONE/FAILED banners. Nav link "Updates" added in
  the admin sidebar next to Health (new `refresh` icon in `app-nav.tsx`).
- `tmp` added to `.gitignore` (restart.txt must not be committed).
- **docs/DEPLOYMENT.md**: new "Updates" section — path A (in-app updater; requires a
  git checkout of the public repo, no credentials, explains tmp/restart.txt Passenger
  restart, work tree must be clean for --ff-only) and path B (SSH fallback); Plesk's
  own git deploy task must stay disabled (exit 243) — this updater replaces it.

## Verification (all pass)
- `npx tsc --noEmit` → 0 errors (i18n key-mirrored).
- `DATABASE_URL="file:./dev.db" npx prisma db push` → in sync (no schema change).
- `npm run build` → ✓ (also re-verified end-to-end by the updater job itself).
- Smoke (prod server :3100, killed afterwards):
  - Email change: duplicate 409 EMAIL_TAKEN; wrong password 400 WRONG_PASSWORD;
    success 200 `emailChanged:true` (with padded input); `/api/auth/me` 200 with the
    NEW email using the same cookie (session re-issued); new email logs in, old 401;
    changed back.
  - Password: wrong current 400; change 200; re-login with new pw 200, old 401;
    changed back.
  - Guards: suspend self 400 / demote self 400 (CANNOT_MODIFY_SELF); promote 2nd user
    → two admins; suspend 2nd 200; demote active 2nd 200; service-level test threw
    LAST_ACTIVE_ADMIN for suspend+demote of the sole admin by a fake caller.
  - Update API: demo user 403 on GET/POST; GET status returned
    `currentCommit=1a08417, remoteCommit=1a08417, upToDate=true`; POST started job,
    concurrent POST 409; job polled to **DONE** with all 5 steps DONE and real git/
    npm/build output in the log ("Already up to date." from git, npm ci, build).
  - Pages: /admin/users, /admin/system, /dashboard/settings 200; fa locale renders
    `<html lang="fa" dir="rtl">` with the new Persian keys; "This is you" badge +
    self-action note present for the admin's own row.

## Caveats / notes
- Email/password change does NOT revoke other sessions (stateless JWTs). Email
  change re-issues the CURRENT session; other devices keep working but show the old
  email until their JWT expires (7d) — acceptable; session revocation is a Phase A
  TODO (#9/#10).
- The updater's build step replaces `.next` under a RUNNING `next start` — in this
  sandbox the old process threw on not-yet-loaded pages until restarted. In
  production this is exactly what `tmp/restart.txt` solves (Passenger restarts the
  app). Caveat: requires a Passenger version that honors restart.txt; otherwise click
  Restart in Plesk after the job shows DONE.
- Updater requires a writable work tree + clean git tree (pull is `--ff-only`);
  npm ci needs npm registry access from the server. `next build` on a small VPS can
  be memory-hungry; the build step timeout is 8 min, overall 10 min.
