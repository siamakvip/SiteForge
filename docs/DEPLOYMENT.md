# Deployment — Plesk + Node.js/Passenger

This guide sets the `dev` branch up on a Plesk server. One external
service is required: a **PostgreSQL** database (Phase 0 made it the only
provider — the schema uses real enums, jsonb columns and a migration
history). Create it via Plesk → Databases on the same subscription.

## Security layout (v0.15.2)

The application root lives **outside the legacy web root**, and the Plesk
Document Root is the static-only `public/` directory **inside** it. This is
forced by the Plesk Node.js panel itself: it validates that the Document
Root is inside the Application Root and refuses anything else.

```
/var/www/vhosts/<domain>/
└── siteforge/          ← application root: repo, .env, .git, .next, storage
│     mode 711 — the web server can only TRAVERSE it, never list or read it
│     (deploy.sh enforces this; .env is chmod 600)
└── public/             ← Document Root: static files only, mode 755
```

nginx serves ONLY what exists under `public/`; every dynamic request is
handled by the Passenger app (`server.js`) running from the application
root. Source, `.env`, `.git`, `prisma/` and `scripts/` are never web-served:
they are not under `public/`, and mode 711 on the app root means the web
server cannot even list the directory — it can only descend into `public/`.
`scripts/deploy.sh` refuses to run from inside `httpdocs` and enforces the
modes on every deployment — the secure layout is self-enforcing.

> Why the app root is 711 and not 700: Plesk's Node.js panel requires the
> Document Root inside the Application Root, so the web server must be able
> to traverse the app root to reach `public/`. 711 grants exactly that —
> traverse-only access, no listing, no reading of anything else. The same
> trade-off any standard Plesk Node.js deployment makes, with the app root
> still outside the legacy `httpdocs` tree.

## 1. Get the code

```bash
cd /var/www/vhosts/yourdomain.com/
git clone -b dev https://github.com/siamakvip/SiteForge.git siteforge
cd siteforge
```

## 2. Configure environment

```bash
cp .env.example .env
openssl rand -base64 48        # paste as AUTH_SECRET (REQUIRED in production)
nano .env                      # DATABASE_URL="postgresql://USER:PASS@host:5432/DBNAME?schema=public"
```

The app refuses to start signing sessions in production without a real
`AUTH_SECRET` (>= 16 chars) — this is intentional (Phase 0 hardening).

**URL-based locales (0.19.0):** set `PUBLIC_BASE_URL=https://YOUR-DOMAIN` in
`.env` — it anchors every canonical/hreflang/OG/sitemap URL so they survive a
domain move (burya.ir is a test domain; the final domain needs only this env
change, no code change). The default language is NOT an env var: pick it in
Admin → Settings → Localization (`Setting.defaultLocale`), per deployment.
Deploy note: `scripts/db-sync.ts` (deploy step 7/10) adds the new
`Setting.defaultLocale` column additively on the first deploy of 0.19.0 —
no manual SQL.

## 3. Build

```bash
npm ci
npx prisma migrate deploy      # apply the committed migration history
npm run seed                   # demo users + showcase; CHANGE the passwords below
npm run build
```

> Security: immediately log in as admin and change the seeded password, or
> edit `prisma/seed.ts` before running it.

## 4. Plesk application setup

In **Plesk → Node.js** for the subscription:

| Setting | Value |
|---|---|
| Application Root | `siteforge` — a sibling of `httpdocs`, **never inside it** |
| **Document Root** | `siteforge/public` — inside the app root (a Plesk requirement), static-only |
| Application Startup File | `server.js` |
| Node.js version | 20+ (22 recommended) |
| Environment | `NODE_ENV=production` |

Then click **NPM install** and **Restart app** in the Plesk Node.js panel.

Why this split: Passenger serves only what exists in the Document Root
(`siteforge/public`) statically and hands every other request to the app;
all source, `.env`, the PostgreSQL credentials and uploaded files
(`storage/`) are outside `public/` and unreachable by URL. The app itself
handles every request through `server.js`.

## 5. Verify

- App URL shows the landing page.
- Log in with the seeded admin → `/admin/health` shows DB + storage OK.
- Create a test user, run the wizard, build a site, open the preview link.

## Migrating the production host out of httpdocs (burya.ir)

The production host was originally deployed with the repo cloned INTO
`httpdocs`. Since v0.15.1 the secure layout above is mandatory
(`deploy.sh` enforces it). Migration, without downtime:

1. **Clone to the new application root** (sibling of `httpdocs`):
   ```bash
   cd /var/www/vhosts/burya.ir
   git clone -b dev https://github.com/siamakvip/SiteForge.git siteforge
   cp httpdocs/.env siteforge/.env
   ```
2. **Deploy**: `cd siteforge && bash scripts/deploy.sh` — builds the app and
   locks the permissions (app root 711, `.env` 600, `public/` 755).
3. **Repoint the Plesk Node.js app**: Application Root → `siteforge`,
   Document Root → `siteforge/public` (Plesk requires the Document Root to
   be inside the Application Root), Startup File → `server.js` (unchanged).
   Then click **Restart app**.
4. **Clean up**: once verified, remove the old copy from `httpdocs` — it is
   no longer referenced (the Document Root now lives inside `siteforge`).
   The script warns if legacy files (`.env`, `server.js`, `src/`) are still
   found in `httpdocs`.
5. If the Plesk Git integration is used, change its **target directory** to
   the `siteforge` folder (an existing directory outside `httpdocs`).

Rollback: revert the Plesk Node.js fields to the previous values and
restart — the old copy in `httpdocs` still worked as before until step 4
deleted it.

## Migrating data from a Phase-A SQLite install

An older deployment can bring its data along (users, sites, plans, ledger
bootstrap):

```bash
npm run db:transfer -- /path/to/legacy/dev.db --dry-run   # inspect first
npm run db:transfer -- /path/to/legacy/dev.db             # idempotent import
npm run verify:transfer                                    # spot checks
```

## Operations notes

- **Jobs (Phase 3)**: builds/plans run through the PG table queue
  (`src/modules/jobs/queue.ts`) with heartbeat + orphan sweep + transport-only
  retries. Default mode `JOB_WORKER=inline` runs the worker inside the web
  process (Passenger-friendly); a long-lived `npm run worker` is available for
  environments that support daemons. Ops manual: [RUNBOOK.md](./RUNBOOK.md).
- **Backups**: back up the Postgres dump (`pg_dump`) and `storage/`.
- **Logs**: structured JSON (`LOG_FORMAT`, default in production) under `log/`
  via Passenger; alert on `"level":"error"`.
- **Updates**:
  ```bash
  git fetch && git checkout dev && git pull
  npm ci && npx prisma migrate deploy && npm run build
  ```
  then restart in Plesk.

## Updates

Two supported paths. **Plesk's own git deploy task should stay DISABLED** — it
exits with code 243 on this setup and can leave a half-deployed tree; the
in-app updater replaces it.

### A) One-click in-app updater (recommended, no SSH)

Open `/admin/system` as an admin and press **Update now**. Requirements:

- The deployment directory must be a **git checkout of the public repo**
  (`git remote -v` shows origin). The repo is public, so **no git credentials
  are needed** — the updater only fetches/pulls.
- The work tree should be clean; the updater pulls with `--ff-only`, so local
  conflicting changes make the job fail (with the git output visible in the
  live log). Re-deploy from a fresh clone if that happens.

What it does (each step streams output to the live log):

1. `git pull --ff-only origin dev`
2. `npm ci`
3. `npx prisma migrate deploy`
4. `npm run build`
5. `mkdir -p tmp && touch tmp/restart.txt`

The `tmp/restart.txt` file is the **Passenger restart signal**: when the file's
mtime changes, Passenger restarts the Node app on its own — no Plesk click
needed. (On Passenger versions without restart.txt support, just click
**Restart app** in Plesk → Node.js after the job shows DONE; the file is
harmless otherwise.) The deployment branch is `dev` (constant `UPDATE_BRANCH`
in `src/modules/admin/system-update.ts`).

### B) SSH fallback

```bash
cd siteforge
git fetch && git checkout dev && git pull --ff-only
npm ci && npx prisma migrate deploy && npm run build
```

then restart the app in Plesk (or `touch tmp/restart.txt`).

## Production deploy (Plesk Git + scripts/deploy.sh)

The production host uses **Plesk's Git integration**: Plesk owns all git
operations (clone/pull into the application root — the target directory
must be `siteforge`, outside the web-served tree) and the **Additional
deployment action** runs the committed script:

```bash
bash scripts/deploy.sh
```

What it does (10 fail-fast steps, see the header of `scripts/deploy.sh`):

1. Security layout guards: refuses to run from inside `httpdocs`, requires
   the `public/` directory (the Plesk Document Root) inside the app root,
   warns about legacy files left in `httpdocs`; pins Node.js 24
   (`/opt/plesk/node/24`), re-executes as the Plesk domain user —
   npm/prisma/next never run as root.
2. Validates `.env`: exactly one `DATABASE_URL`, **PostgreSQL only** (no
   SQLite fallback), committed schema must declare `provider = "postgresql"`;
   locks the app tree to `chmod 711` (traverse-only), `public/` to `755`,
   and `.env` to `600`.
3. `npm ci --include=dev`, `prisma generate` (the client is generated into
   `src/generated/prisma`, which is gitignored — every install must regenerate
   it; npm ≥ 11.5 runs the dependency install scripts approved in
   `package.json#allowScripts` automatically).
4. `prisma db push` **without** `--accept-data-loss` — no-op when in sync,
   refuses destructive changes (existing production data is preserved).
   The management-essentials columns (`Site.deletedAt`,
   `User.sitesLimitOverride`, `User.tokenQuotaOverride`, enum value
   `SiteStatus.DELETED`) are additive — `db push` applies them safely; CI
   proves the same shape with `prisma migrate deploy`.
5. Seeds only when the database is actually uninitialized
   (`scripts/seed-if-needed.ts` — admin users + plans check).
6. `next build`, then the Passenger restart signal (`tmp/restart.txt`).

Ops tools shipped alongside:

```bash
npx tsx scripts/reset-admin.ts <email> <newPassword>            # reset password
npx tsx scripts/reset-admin.ts <email> <newPassword> --create   # create admin if missing
```

## Prisma 7 notes (December 2026 upgrade)

- **Client**: Rust-free (query compiler + `@prisma/adapter-pg` driver adapter,
  no engine binaries at request time). `prisma generate` writes to
  `src/generated/prisma` (gitignored) — not `node_modules/.prisma`.
- **Config**: `prisma.config.ts` at the repo root is the single CLI config
  (schema path, migrations path, seed command). The old `package.json#prisma`
  key is gone. Since Prisma 7 the CLI no longer loads `.env` itself — the
  config file loads it via `dotenv/config`, and `deploy.sh` exports the
  validated `DATABASE_URL` anyway.
- **Install scripts**: npm ≥ 11.5 refuses to run dependency install scripts
  until approved. The approved list lives in `package.json#allowScripts`
  (currently `esbuild`, `prisma`, `@prisma/engines`,
  `@embedded-postgres/linux-x64`). If `npm ci` ever fails with an
  "install scripts not yet covered by allowScripts" error, run
  `npm approve-scripts <package>` locally, commit the diff, re-deploy.
- **Deploy blocker (2026-12)**: the production deploy stalled at step 7/10
  (`prisma db push`) because blocked install scripts left the Prisma engines
  and esbuild binaries unprovisioned. The `allowScripts` policy above is the
  fix; no server-side change is required beyond pulling this revision.

## Roadmap to production (cloud)

Optional Redis/BullMQ backend for the job queue (the PG table queue is the
default — call sites only touch `src/modules/jobs/queue.ts`, so swapping the
backend is contained), real payment module (the billing service already has a
provider seam behind `Setting.mockPayment`), custom domains with Let's
Encrypt, and CDN in front of `public/` assets.
