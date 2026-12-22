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
│  │   ├─ prompts.ts        #   prompt templates (tuning point)
│  │   └─ mock/             #   deterministic generators (no API key needed)
│  ├─ builder/              # runner.ts (4-phase job pipeline), site-service.ts, diff.ts
│  ├─ runtime-engine/       # SiteSpec renderer + 14 section components
│  └─ analytics/            # usage queries, Umami config
├─ lib/                     # db client, auth guards, i18n glue, utils
├─ i18n/                    # en/fa dictionaries (key-mirrored; tsc enforces)
└─ components/              # design system + app chrome
```

## Core contracts

1. **SiteSpec** (see docs/SITESPEC.md) — the portable JSON description of a
   generated website. Produced by `ai-gateway` (`purpose="plan"`), stored in
   `Site.specJson`, rendered by `runtime-engine`, mutated only via ChangePlan
   ops (`builder/diff.ts`). Because sites are data, not code: edits cost
   tokens ~100x less than codegen, previews are instant, and post-type
   extension is a schema change — not a rewrite.
2. **ChangePlan ops** — `setBrandColor`, `setTheme`, `rewriteSectionText`,
   `addSection`, `updateContact`, `addContentType`. Every change to a live site
   is proposed as a plan (PENDING) and applied only on explicit user confirm.
3. **AiCall purposes** — exactly `plan | build | chat | extend`. Every AI call
   (mock or real) writes a ledger row; monthly usage is enforced against the
   user's plan quota (`Free 50k / Starter 300k / Pro 1M`).
4. **AI provider** — OpenAI-compatible `chat/completions`. Provider, model,
   key live in the admin Settings singleton; swapping providers (GLM, Kimi,
   OpenAI, a router) is configuration, not code.

## Data flow

```
Wizard ──► ai-gateway(plan) ──► Site (PLANNING) ──► user confirm
      ──► builder runner (analyze→schema→content→assemble, in-process job)
      ──► Site (READY, specJson) ──► /preview/{ownerId}/{slug}   [runtime engine]
      ──► revision chat ──► ChangePlan(PENDING) ──► Apply ──► specJson mutated
      ──► extend ──► addContentType op ──► content manager + new page
```

## Distribution path (when needed)

| Split | How |
|---|---|
| API layer out | Route handlers are thin; move module services behind a standalone API (same repo → different deploy) |
| DB out | All access via repositories; swap `DATABASE_URL` + provider (SQLite → PostgreSQL is a schema-level change, see DEPLOYMENT.md) |
| AI + builder out | `ai-gateway` + `builder` talk to the rest only via services and the BuildJob table → extractable as a worker service; job runner interface is BullMQ-ready |
| Scale reads | Umami is already external; runtime engine is stateless |

## Security posture

- Document Root = `public/` only; `.env`, `prisma/dev.db`, `storage/` are
  outside the webroot and never served
- Uploads stored outside public, served through authenticated routes
- Sessions: signed JWT in httpOnly cookie; role guard middleware for
  `/dashboard` and `/admin`; suspended-user gating
- AI outputs sanitized (`sanitizeSpec` / `sanitizeDiff`) before touching specJson
