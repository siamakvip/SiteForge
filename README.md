# SiteForge — AI-native website builder

Build production-ready websites from a plain-language brief: an AI plans the
site, the user confirms the plan, the platform builds it, and the owner refines
it by chatting with the AI. Built as a modular monolith that can be split into
distributed services later.

## Stack

- **Next.js 15 (App Router) + TypeScript** — UI and API in one codebase
- **Prisma + PostgreSQL** — real enums, jsonb payloads, migration history (Phase 0)
- **Spec versioning** — append-only ledger with snapshot/rollback per site (Phase 0)
- **Custom JWT session auth** (`jose` + `bcryptjs`, httpOnly cookie, mandatory `AUTH_SECRET` in production)
- **In-process job runner** (interface-compatible with a future BullMQ/Redis worker)
- **Umami** — optional, DB-driven analytics injection

## Quickstart (development)

```bash
npm install
npm run db:up                 # start the embedded PostgreSQL 17 (port 5433)
cp .env.example .env          # DATABASE_URL points at the embedded instance
npx prisma migrate dev        # apply migrations + generate client
npm run seed                  # plans, settings, showcase, demo users
npm run dev                   # http://localhost:3000
```

Seeded demo accounts (development only):

| Role  | Email                | Password     |
|-------|----------------------|--------------|
| Admin | admin@siteforge.dev  | Admin1234!   |
| User  | demo@siteforge.dev   | Demo1234!    |

> Change these immediately on any shared/test server.

## Feature map

- `/` bilingual landing (EN/FA + RTL), `/showcase`, `/pricing`
- `/dashboard` — sites, usage (token ledger + monthly quota + mock/real split), billing (mock payment gateway), settings
- `/dashboard/new` — 5-step intake wizard: domain → business → style (showcase picker + file uploads) → review
- Plan page: AI-generated SiteSpec with a **mandatory confirm gate** before any build
- Build pipeline: 4 general phases (`analyze → schema → content → assemble`), each run committed as a version
- `/preview/{ownerId}/{slug}` — runtime engine rendering the JSON SiteSpec (14 section types); Persian slugs supported end-to-end
- Revision chat: AI proposes a ChangePlan; nothing applies until the owner clicks Apply
- `/dashboard/sites/{id}/versions` — version history with one-click rollback (restores never destroy anything)
- "Extend site": add post-types (e.g. Courses) via prompt → structured plan → confirm → content manager
- `/admin` — users, sites, settings (AI API config, Umami, quotas), jobs, health, showcase CRUD

## AI configuration

Works with **zero AI keys** — deterministic mock generators produce realistic
results (and simulated token usage) so the whole flow is testable offline.
Set an OpenAI-compatible API in `/admin/settings` (`aiBaseUrl`, `aiApiKey`,
`aiModel`) and the gateway switches to the real model automatically, with
strict output sanitization and mock fallback on parse failure. Compatible with
GLM, Kimi, DeepSeek, OpenAI, or any OpenAI-compatible router.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — module layout, contracts, roadmap
- [docs/SITESPEC.md](docs/SITESPEC.md) — the portable JSON site contract
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — Plesk/Passenger test-server setup, PostgreSQL migration path

## Branching

- `main` — stable, deployable; PRs only, CI must pass
- `dev` — integration branch for ongoing work; CI runs on every push

## Repository hygiene

`.env`, `prisma/dev.db`, `storage/`, `uploads/` are never committed.
See `.env.example` for the required environment variables.
