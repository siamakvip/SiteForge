# Architecture

## Style: Modular Monolith (distribution-ready)

One deployable app, hard module boundaries. Each module owns its controllers
(thin route handlers), services (business logic) and repositories (Prisma
access). Cross-module calls go through service functions — never direct DB
queries on another module's tables. This keeps every layer separable later:
API routes can move behind a standalone API service and modules can become
services without rewriting logic.

```
src/
├─ app/                     # Next.js App Router — pages + thin API handlers
├─ modules/
│  ├─ identity/             # auth, users, roles, sessions
│  ├─ billing/              # plans, subscriptions, mock payment provider
│  ├─ intake/               # wizard, uploads (storage outside public/)
│  ├─ ai-gateway/           # ONLY entry point to LLMs
│  │   ├─ index.ts          #   chat() — provider dispatch + ledger + quota
│  │   ├─ quota.ts          #   monthly token quota enforcement (402 on exceed)
│  │   ├─ spec.ts           #   SiteSpec types + sanitizeSpec()/sanitizeDiff()
│  │   ├─ blueprint.ts      #   SiteBlueprint (ENGINE-PIVOT P1): engine/tokens/pages/widgets/brief
│  │   ├─ prompts.ts        #   prompt templates (tuning point)
│  │   └─ mock/             #   deterministic generators (no API key needed)
│  ├─ builder/              # runner.ts / plan-runner.ts (in-process job pipelines), site-service.ts, diff.ts, versioning.ts (spec+blueprint ledger + rollback)
│  ├─ media/                # Phase 2 image pipeline: slots.ts (content-aware slots), generate.ts (local SVG + openai-images), store.ts (permanent files), pipeline.ts (build phase), service.ts (uploads/status)
│  ├─ runtime-engine/       # SiteSpec renderer + 14 section components + media.tsx (SfImage)
│  ├─ growth/               # Growth & Offers Engine: placement/eligibility/ranking/frequency pipeline (docs/GROWTH.md)
│  └─ analytics/            # usage queries, Umami config
├─ lib/                     # db client, auth guards, i18n glue, utils
├─ i18n/                    # en/fa dictionaries (key-mirrored; tsc enforces)
└─ components/              # design system + app chrome
```

## Core contracts

1. **SiteSpec** (see docs/SITESPEC.md) — the portable JSON description of a
   generated website. Produced by `ai-gateway` (`purpose="plan"`), stored in
   `Site.specJson` (jsonb), rendered by `runtime-engine`, mutated only via
   ChangePlan ops (`builder/diff.ts`). Because sites are data, not code: edits
   cost tokens ~100x less than codegen, previews are instant, and post-type
   extension is a schema change — not a rewrite.
2. **Spec version ledger** (`SiteVersion` + `builder/versioning.ts`) — every
   committed spec state is an append-only row tagged with its source:
   `BUILD` (first generation), `REBUILD` (later wholesale regeneration),
   `CHAT_APPLY` (applied ChangePlan), `MANUAL` (content-manager saves and
   dashboard restores). Invariant: `Site.specJson` always equals the highest
   `versionNo`'s spec — all writes go through `commitSpec()`, which inserts
   the row and updates the site in one transaction and dedupes identical
   content. Restore = append a `MANUAL` row with the old content, so rollback
   is itself reversible and no user edit can be destroyed by a rebuild
   (roadmap scenario S3).
3. **ChangePlan ops** — `setBrandColor`, `setTheme`, `rewriteSectionText`,
   `addSection`, `updateContact`, `addContentType`. Every change to a live site
   is proposed as a plan (PENDING) and applied only on explicit user confirm.
   `applyOps` reports each rejected op with its reason instead of swallowing
   it; the apply response carries `opsApplied` / `opsRejected`.
4. **AiCall purposes** — exactly `plan | build | chat | extend`. Every AI call
   (mock or real) writes a ledger row; monthly usage is enforced against the
   user's plan quota (`Free 50k / Starter 300k / Pro 1M`). Mock rows
   (`provider = "mock"`) never consume quota — demo content is free — and are
   refused with a transparent `AI_MOCK_DISABLED` (503) error when the admin
   kill-switch (Settings → "Disable the built-in sample generator") is on.
   Mock-generated sites show an honest "sample generator" banner to their
   owner on the preview page.
5. **AI provider** — OpenAI-compatible `chat/completions`. Provider, model,
   key live in the admin Settings singleton; swapping providers (GLM, Kimi,
   OpenAI, a router) is configuration, not code.

## Data flow

```
Wizard ──► ai-gateway(plan) ──► Site (PLANNING) + SiteVersion v1 (BUILD)
      ──► user confirm ──► builder runner (analyze→schema→content→images→assemble)
      ──► Site (READY) + SiteVersion (REBUILD if content changed)
      ──► /preview/{ownerId}/{slug}   [runtime engine]
      ──► revision chat ──► ChangePlan(PENDING) ──► Apply ──► SiteVersion (CHAT_APPLY)
      ──► content manager save ──► SiteVersion (MANUAL)
      ──► dashboard "Version history" ──► restore ──► SiteVersion (MANUAL, reversible)
```

## Database & local infrastructure (Phase 0 baseline)

- **PostgreSQL** is the development/production baseline (SQLite was retired in
  Phase 0). All state machines are real enums; JSON payloads (spec, intake,
  job phases/log/result, diffs, ticket context, plan features) are native
  `jsonb` columns.
- Local dev boots an embedded PostgreSQL 17 via `npm run db:up`
  (`scripts/db-up.sh`, data dir `.pgdata/`, port 5433) — no Docker needed.
  `DATABASE_URL` lives in `.env` (see `.env.example`); `src/lib/db.ts`
  ignores any foreign/file-based URL it inherits from the environment.
- Migrations are real Prisma migrations (`npm run db:migrate`);
  `npm run db:transfer -- <legacy.sqlite> [--dry-run]` migrates a Phase-A
  SQLite database (jsonb conversion + version-ledger bootstrap, idempotent,
  proven by `scripts/verify-transfer.ts`).
- Tests & smoke checks:
  - `npm test` — unit tests for `sanitizeSpec` / `sanitizeDiff` / `safeSlug`
    (incl. Persian slugs) / `applyOps` / `extractJson`
  - `npm run smoke:versioning` — S3 versioning mechanics, service level
  - `npm run smoke:mock` — mock quota exemption + kill-switch reversibility
  - `node scripts/e2e-smoke.mjs` — HTTP round-trip against a running dev
    server (wizard → build → chat → apply → versions → restore, uploads,
    Persian slugs)
  - `npx tsx scripts/transfer-sqlite-to-pg.ts <file> --dry-run` +
    `npx tsx scripts/verify-transfer.ts` — legacy data migration proof (run
    the trio against a fresh `prisma migrate reset --skip-seed` database)

## Distribution path (when needed)

| Split | How |
|---|---|
| API layer out | Route handlers are thin; move module services behind a standalone API (same repo → different deploy) |
| DB out | All access via repositories; point `DATABASE_URL` at any PostgreSQL instance |
| AI + builder out | `ai-gateway` + `builder` talk to the rest only via services and the BuildJob table → extractable as a worker service; job runner interface is BullMQ-ready |
| Scale reads | Umami is already external; runtime engine is stateless |

## Security posture

- Document Root = `public/` only; `.env`, `.pgdata/`, `storage/` are outside
  the webroot and never served
- Uploads stored outside public, served through authenticated routes
- Sessions: signed JWT in httpOnly cookie; role guard middleware for
  `/dashboard` and `/admin`; suspended-user gating
- AI outputs sanitized (`sanitizeSpec` / `sanitizeDiff`) before touching specJson
- Version ledger access is owner/admin-only (`/api/sites/[id]/versions*`)
