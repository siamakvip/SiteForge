# Deployment — Plesk Git Deployment (Node.js/Passenger)

The deployment model: **Plesk owns Git entirely** (clone, pull, checkout,
file sync into the web directory). The repo ships `scripts/deploy.sh`, which
runs as the repository's **Additional deployment action** and owns everything
*after* the pull:

```
npm ci → prisma generate → prisma db push → seed → next build → Passenger restart
```

The script never runs git commands and never needs a `.git` directory — it
works on whatever files Plesk placed into the deployment directory.

**The deployed app is PostgreSQL-only.** `prisma/schema.prisma` is committed
with `provider = "postgresql"` and the deploy script validates the
PostgreSQL connection before it runs anything — there is no SQLite fallback
in deployment. Local development uses the companion
`prisma/schema.dev.prisma` (see §3).

## 1. One-time Plesk setup

1. **Back up** (only when migrating an existing app directory): `.env`, the
   PostgreSQL dump and `storage/` + `uploads/`.
2. **Clear the target directory** if it is not empty — e.g.
   `mv httpdocs httpdocs.old`. The Git extension needs a clean directory to
   clone into.
3. **Create the Git repository in Plesk** — Websites & Domains → **Git** →
   Add repository:
   - Repository type: **Remote Git hosting**
   - Remote URL: `https://github.com/siamakvip/SiteForge.git` (public repo,
     no credentials needed)
   - Branch: `dev` (or `main` for production)
   - Target directory: the original app path (e.g. `httpdocs`)
   - **Additional deployment actions** (expand "More options" in the same
     form, or edit the repository afterwards):
     ```
     bash scripts/deploy.sh
     ```
4. **Restore `.env` into the new directory immediately** (from `.env.example`
   if this is a fresh install; set a fresh `AUTH_SECRET` via
   `openssl rand -base64 48`). Rules the deploy script enforces:
   - `DATABASE_URL` must be **PostgreSQL** (`postgresql://…` or `postgres://…`)
     — there is no SQLite fallback; anything else aborts the deploy.
   - Exactly **one** `DATABASE_URL` definition (duplicates abort the deploy).
   - The database itself must exist first: create it in **Plesk → Databases**.
5. **Point Node.js at the app** — Websites & Domains → **Node.js**:

   | Setting | Value |
   |---|---|
   | Application Root | the app directory (e.g. `httpdocs`) |
   | **Document Root** | `<app>/public` — never the project root |
   | Application Startup File | `server.js` |
   | Node.js version | **24** (the deploy script pins `/opt/plesk/node/24/bin`) |
   | Environment | `NODE_ENV=production` |

   Why Document Root must be `public`: Passenger then serves only static
   assets from `public/`; all source, `.env`, and uploaded files stay
   outside the webroot and are unreachable by URL.
6. **First deploy**: press **Update** (or **Pull / Deploy**) once in the Plesk
   Git panel — Plesk pulls the code and then runs `scripts/deploy.sh`
   automatically (install → schema → seed → build → restart). Nothing to do
   on SSH.

### Run as the domain system user

The domain system user is **`burya`** (group `psacln`). Plesk already runs
deployment actions as that user, so npm/prisma/seed/build all execute as
`burya` — never as root. If you ever run `scripts/deploy.sh` manually **as
root**, the script repairs the ownership of build artifacts left by past
root runs (only `node_modules`/`.next`/`tmp`, only where wrong owners are
found — this is what previously caused
`EACCES: permission denied, unlink '.next/…'`) and then re-executes itself
as `burya`. No broad `chown`, no `chmod 777`, and on the normal Plesk path
none of this ever runs.

## 2. What `scripts/deploy.sh` guarantees

- **No git operations.** Pull/checkout belong to Plesk; the script is
  CWD-independent and expects the fixed document root
  `/var/www/vhosts/burya.ir/httpdocs` (override with `DEPLOY_APP_DIR` if the
  path ever changes).
- **PostgreSQL only.** Before Prisma runs anything, the script validates:
  `.env` exists, `DATABASE_URL` is defined exactly once and starts with
  `postgresql://`/`postgres://`, and `prisma/schema.prisma` declares
  `provider = "postgresql"`. Any mismatch stops the deploy with a clear
  error. Connection details are never printed (URLs are masked in output).
- **Strict Node.js 24** — `/opt/plesk/node/24/bin` must exist, otherwise the
  script fails with instructions (install the version in Websites & Domains →
  Node.js).
- **Runs as `burya`** — root never builds; see above.
- **Fail fast, named steps** — every step is announced (`[7/10] prisma db
  push`) and a failure aborts the run with the failing step and cause.
- **Data-safe schema sync** — `prisma db push` runs **without**
  `--accept-data-loss`: when the database is already in sync it is a no-op;
  additive changes are applied; destructive changes abort the deploy for
  manual review. No `--force-reset`, no drops — the existing PostgreSQL
  database and its data are preserved. `.env` and `uploads/` are never
  written by the script.
- **Seed only when needed** — `scripts/seed-if-needed.ts` checks the
  database first (admin user + plans present → skipped); the seed logic
  itself (`prisma/seed.ts`, idempotent upserts) is untouched and only runs
  against PostgreSQL.
- **PATH-independent seed** — the seed runs `tsx` from the project-local
  `node_modules/.bin/tsx`, and `tsx` lives in **dependencies**, so it
  survives production-only installs.
- **Install scripts allow-listed** — npm 12 blocks dependency lifecycle
  scripts by default. The repo carries a committed `allowScripts` map in
  package.json approving exactly the four packages that need them
  (`@prisma/client`, `@prisma/engines`, `esbuild`, `prisma`). `npm ci` on
  the server picks this up automatically — nothing to configure there.
- **Restart signal** — touches `tmp/restart.txt`, Passenger's restart
  mechanism for Plesk Node.js apps (no PM2 or other supervisors).

> **Never use the Node.js panel “NPM install” button for updates.** With
> `NODE_ENV=production` it performs a production-only install and prunes
> devDependencies (prisma CLI, typescript, tailwind…) — the app builds on
> the server, so those are deploy-time requirements. That is exactly what
> produced the `ENOENT: tsx prisma/seed.ts` deploy failure. The deploy
> script installs with `npm ci --include=dev`, which overrides any such
> setting — always press **Update** in Plesk → Git instead.

## 3. Database: PostgreSQL (production) vs schema.dev.prisma (local/CI)

- **Production truth:** `prisma/schema.prisma` is committed with
  `provider = "postgresql"` and is what the deploy script generates the
  client from and pushes to the database. Never edit the provider by hand on
  the server — the script validates it before every deploy.
- **Local dev / CI:** `prisma/schema.dev.prisma` is an identical companion
  schema with `provider = "sqlite"` for zero-setup development and the CI
  workflow. It is never used by deployment. Keep the two files' models in
  sync (only the datasource block differs):
  ```bash
  npx prisma generate --schema prisma/schema.dev.prisma
  npx prisma db push  --schema prisma/schema.dev.prisma
  ```

`/admin/health` in the running app reports the detected database type — it
should always show PostgreSQL.

## 4. Verify

- App URL shows the landing page.
- Log in with the seeded admin → `/admin/health` shows DB + storage OK.
- Create a test user, run the wizard, build a site, open the preview link.
- `/admin/system` shows *up to date* and the current commit.

## Forgot the admin password?

`prisma db push` creates the schema but does **not** create the admin user —
the admin (and demo data) only exist after the seed step (the deploy script
runs it automatically when the database is still uninitialized). If login
fails with the seeded credentials, or you need recovery, use the standalone
script (works on PostgreSQL):

```bash
npx tsx scripts/reset-admin.ts admin@siteforge.dev 'NewStrongPass!'          # reset password
npx tsx scripts/reset-admin.ts admin@siteforge.dev 'NewStrongPass!' --create # create admin if missing
```

To force a re-seed manually: `node_modules/.bin/tsx prisma/seed.ts` (the
seed is idempotent — upserts).

Once logged in, change email/password any time from **Dashboard → Settings**
(self-service, no SSH needed).

## Operations notes

- **Jobs**: builds run in-process (fire-and-forget). Restarting the app
  mid-build can leave a job stuck in RUNNING — check `/admin/jobs` and
  re-trigger from the site's plan page. The queue interface is BullMQ-ready;
  a Redis worker is the production hardening step.
- **Media library (AI images)**: imagery is AI-generated (stock APIs were
  retired Dec 2026 — see ROADMAP §1.5). Generated files are stored locally
  under `uploads/media/…` (content-addressed) and served via
  `/api/media/<id>`; prompt + model metadata is kept for every asset.
  Configure the image endpoint/model under `/admin/settings` → AI Gateway.
  Legacy STOCK rows from before the pivot remain valid and served.
  **Back up `uploads/` together with the database** — the `Asset` rows
  reference files in it.
- **Backups**: back up the PostgreSQL dump (`pg_dump`), `storage/`
  and `uploads/`.
- **Logs**: `log/` under the app root via Passenger; watch for AI gateway
  errors and deploy output (Plesk → Git → repository → deployment log).

## Updates

Updating = one click: **Plesk → Git → Update** (or enable auto-update in the
repository settings). Plesk pulls and the additional deployment action
(`bash scripts/deploy.sh`) rebuilds and restarts. Never run manual
`git pull` against the Plesk-managed directory — Plesk tracks the working
copy state itself and a manual pull can desync it (read-only
`git log`/`git status` are fine).

Fallbacks, in order of preference:

1. **Re-run the deploy action via SSH** (rebuild without touching git — safe
   at any time, runs as `burya` even when started from root):
   ```bash
   /var/www/vhosts/burya.ir/httpdocs/scripts/deploy.sh
   ```
   Useful after a failed build, after editing `.env`, or after restoring
   files. Note: this does not pull new code — press Update in Plesk for that.
2. **In-app updater** (`/admin/system`, no SSH): shows current vs remote
   commit and runs the same pipeline in-process with a live log. This is the
   no-SSH fallback; prefer the Plesk pipeline (build memory/time limits are
   friendlier outside the Passenger process).

> The build (`next build`) is what actually ships a new version — a pull
> alone changes nothing for Passenger. That is why the deploy action always
> rebuilds.
