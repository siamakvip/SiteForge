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

---

# PROD BUGFIX + PLAN-JOB UX (Task 6-c)

## What was built

Production bug: user clicked "Generate my plan" and got `Unexpected token '#', "# Sep — Ca"... is not valid JSON`.
Root causes fixed: (1) the real-AI path did raw `JSON.parse(result.text)` and on ANY
parse/sanitize failure silently fell through to the mock; (2) `errorResponse()` leaked
raw `e.message` internals to users; (3) plan generation was a synchronous blind wait.

### 1. Tolerant LLM JSON extraction (`src/modules/ai-gateway/extract-json.ts`)
- `extractJson(text): unknown | null` — trims, then tries in order: content of a
  markdown fence (```json … ``` incl. unterminated trailing fence), the raw text,
  and the FIRST balanced top-level `{...}` block (`firstBalancedObject`, brace
  counting that respects strings/escapes). Returns null when nothing parses.
  Used at ALL five parse sites in `ai-gateway/index.ts` (plan/revision/extend/build
  real + the mock path of each, for uniformity).
- `errors.ts` — `AiApiError` (transport/HTTP-level: timeout, 5xx, DNS, non-JSON
  HTTP envelope) vs `AiOutputInvalidError` (`code = "AI_OUTPUT_INVALID"`,
  message is user-safe English).
- **Fallback policy (do not regress)**: real API configured + output not parseable
  into a valid spec/diff → `AiOutputInvalidError` (502), NEVER a silent mock
  fallback (users pay for the real model). Mock fallback ONLY for
  transport/HTTP-level failures (network, 5xx, non-JSON envelope). Quota always
  propagates. Transport fallback calls `chat({ forceMock: true })` so a dead real
  API is not hit twice (this was broken before — the old fallback re-called the
  real API because `chat()` re-read settings).
- `callRealApi` reads `res.text()` FIRST, tries `JSON.parse`; on failure logs the
  first ~120 chars to the server console (`[ai-gateway]` prefix, server-only) and
  throws `AiApiError("AI API returned a non-JSON response (HTTP n)")`.
- Parse/sanitize failures log `[ai-gateway] <purpose>: …` with the 120-char raw
  head + which stage failed (no JSON found vs sanitizeSpec/sanitizeDiff rejected).
- Shared plumbing: `realOutputOrThrow()` in index.ts (one implementation for all
  four real paths).

### 2. No more technical leaks (`src/lib/api.ts`)
- `errorResponse()`: QuotaExceededError → 402 (unchanged); errors with a
  `STATUS_BY_ERROR` code (own `code` prop or `message`) → that status with
  `{ error, code }`; ANYTHING else → `console.error("[api] …", e)` server-side +
  HTTP 500 `{ error: "Something went wrong. Please try again." }`.
- `STATUS_BY_ERROR` additions: `AI_OUTPUT_INVALID: 502`, `PLAN_IN_PROGRESS: 409`,
  `INVALID_INTAKE: 400`.
- Client sweep (`res.json()` now always `.catch(() => null)` + friendly inline
  error state with Retry): `building-progress.tsx` (+ `build.pollError` key),
  `admin-sites.tsx`, `admin-users.tsx` (list + detail), `admin-settings-form.tsx`
  (GET), `admin-system-update.tsx` (status load + log snapshot), and
  `admin-showcase.tsx` (found in the wider sweep). Admin surfaces are English;
  user-facing ones are bilingual.

### 3. Async plan generation — PLAN job type
- `src/modules/builder/plan-runner.ts` (sibling of runner.ts; runner.ts untouched):
  `PLAN_PHASES = analyze / structure / content / finalize` (labels: "Analyzing your
  requirements", "Designing the site structure", "Drafting content and copy",
  "Finalizing your plan"). `enqueuePlanJob(siteId, userId)` creates a BuildJob
  `type: "PLAN"` (schema comment updated to `BUILD | REVISION | PLAN`), sets site
  → PLANNING, fire-and-forget like build. Phase pacing 0.8–1.2s; the real
  `gatewayPlan` call happens inside `content` (real AI may take longer — phase
  just stays RUNNING). Success → spec stored, site stays PLANNING, job DONE
  (`resultJson = {pages, sections, contentTypes, regenerated, durationMs}`).
  Failure → job FAILED with `resultJson = {error: QUOTA_EXCEEDED |
  AI_OUTPUT_INVALID | GENERIC, message}`; site is kept retryable: shells (no
  specJson) become `status: FAILED` (retry from /planning or the sites list),
  sites that already had a spec (regenerate) are restored to their previous
  status — regenerating a READY site never destroys it.
- Routes: `POST /api/wizard/plan` now pre-checks quota synchronously (402
  immediately), creates the site shell, enqueues the PLAN job and returns
  `{ siteId, jobId }` in ms (measured 18ms in mock). `GET /api/sites/[id]/plan-job`
  = latest PLAN job (status+phases+result, same shape as GET /job). `POST
  /api/sites/[id]/plan-job` = (re-)enqueue PLAN job for an existing site — used by
  Retry on /planning AND by "Regenerate plan" on the plan page; quota pre-check →
  402; BUILDING → 409 BUILD_IN_PROGRESS; active job → 409 PLAN_IN_PROGRESS.
  Old synchronous `POST /api/sites/[id]/replan` was REMOVED (all callers moved to
  plan-job POST). GET `/api/sites/[id]/job` (build) untouched.
- Page `/dashboard/sites/[id]/planning` + `src/components/plan-progress.tsx` —
  same visual language as building-progress (orb + checklist), polls plan-job
  every 1.5s, DONE → redirect to /plan (server page also bounces if the latest
  PLAN job is already DONE), FAILED → friendly bilingual message by
  `result.error` (QUOTA_EXCEEDED → upgrade card → /dashboard/billing;
  AI_OUTPUT_INVALID → "The AI service returned an unexpected response. Please try
  again or switch to mock mode in admin settings."; generic → failedDesc) +
  Retry / Cancel. Cancel on a shell (no spec) confirms + DELETEs the site →
  wizard; on a site with a spec it's just "Back to plan" (no delete). Phase labels
  are bilingual via `planjob.phase.*` dictionary keys (stored labels are English
  fallbacks). Poll transport errors show a bilingual note and keep polling.
- Wizard step 5 redirects to `/planning` instead of `/plan`; `plan-actions.tsx`
  regenerate → plan-job POST → /planning (intake prop removed — runner reads
  `site.intakeJson`).
- Sites list (`/dashboard/sites`): PLANNING without spec → link to /planning;
  FAILED without spec → "Retry planning" → /planning; FAILED with spec →
  building retry (unchanged).
- /admin/jobs renders PLAN jobs too (type column already generic).

## i18n keys added (en.ts + fa.ts, mirrored; tsc-enforced)
`planjob.title, planjob.subtitle, planjob.done, planjob.redirecting,
planjob.autoRedirect, planjob.failedTitle, planjob.failedDesc,
planjob.quotaFailed, planjob.aiInvalid, planjob.retry, planjob.cancelShell,
planjob.cancelShellConfirm, planjob.backToPlan, planjob.shellKeptNote,
planjob.regenerateNote, planjob.pollError, planjob.phase.analyze,
planjob.phase.structure, planjob.phase.content, planjob.phase.finalize,
build.pollError`

## Smoke tooling (scripts-tmp/, temp :3100 server + dummy AI on :3200)
- `smoke.mts` — updated to the async flow: POST plan <2s w/ jobId, poll plan-job
  → DONE with exactly `analyze,structure,content,finalize`, site PLANNING w/
  specJson, plan page 200, build unchanged, regenerate via plan-job POST (409 on
  concurrent), quota 402 on plan-job POST, coded-error shapes.
- `smoke-ai.mts` — extractJson unit checks (fenced / prose-wrapped / embedded
  balanced object w/ tricky strings / unterminated fence / pure prose → null /
  truncated → null) + full fake-AI e2e: dummy OpenAI-compatible endpoint
  (node:http) → admin settings → markdown answer → PLAN job FAILED
  AI_OUTPUT_INVALID with NO mock fallback (specJson null, shell FAILED-retryable)
  → switch dummy to fenced JSON → POST plan-job retry → DONE, stored spec
  `brand.name === "Fenced Cafe"` (tolerant extraction proven) → chat while
  markdown → HTTP 502 `{code:"AI_OUTPUT_INVALID", error:"The AI service returned…"}`.
- `errcheck.mts` — errorResponse leak check (generic SyntaxError/driver errors →
  500 generic fallback only; coded/502/402 keep their shapes).
- `dummy-ai.mts` — standalone dummy endpoint (MODE=markdown|fenced|html) for
  manual tests.
- NOTE for verification: run the temp prod server from an ISOLATED copy of the
  project (this sandbox's `next dev` on :3000 shares `.next` with `next build`;
  a `next start` against the shared `.next` after file edits can load mixed
  chunks — happened once and produced phantom old-code behavior). Copy with
  `cp -al` hardlinks for node_modules + parent dir placement so `@tailwindcss/postcss`
  resolves from `/home/z/my-project/node_modules`.

## Verification (all pass)
- `npx tsc --noEmit` → 0 errors. `DATABASE_URL="file:./dev.db" npx prisma db push` ✓.
- `npm run build` ✓ (49 routes incl. `/api/sites/[id]/plan-job` + planning page; replan gone).
- smoke-ai: **29/29** (incl. markdown → AI_OUTPUT_INVALID no-mock-fallback; fenced → DONE real spec; 502 friendly; html envelope → mock fallback kept; mock after reset OK).
- smoke.mts: **42/42** (async wizard flow, 4 plan phases, regenerate, 409s, quota 402s, chat/extend/apply/preview unchanged, admin OK).
- errorResponse: the EXACT production error string → `500 {"error":"Something went wrong. Please try again."}`; coded errors unchanged.
- FA: `/planning` renders `<html lang="fa" dir="rtl">`; Persian planjob strings ship in the client bundle.

## Deviations / notes
- On plan failure the shell site is NOT auto-deleted: it is kept FAILED-retryable
  so the Retry button can work; Cancel (confirm → DELETE) is the cleanup path, and
  the sites list surfaces FAILED shells with "Retry planning". Regenerate failures
  restore the previous site status (READY sites stay READY).
- `POST /api/wizard/plan` response no longer includes `usage`/`provider`
  (wizard UI never used them; quota is pre-checked and 402s synchronously).
- Build jobs and plan jobs share the BuildJob table + the same
  QUEUED/RUNNING guard — a site can never run a PLAN and a BUILD job at once.
- `/admin/jobs` will list PLAN rows (existing generic table; phases render as-is).
- Stale RUNNING plan jobs after a server restart behave like stale build jobs
  (visible in /admin/jobs); recovery is still a later-phase TODO.
