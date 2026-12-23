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

SQLite works out of the box for testing; PostgreSQL is the documented
production target (the provider is derived automatically — see §3).

## 1. One-time Plesk setup

1. **Back up** (only when migrating an existing app directory): `.env`, the
   database (`prisma/dev.db` or a Postgres dump) and `storage/` + `uploads/`.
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
   `openssl rand -base64 48`). The deploy script refuses to run without a
   `DATABASE_URL` — by design, so a missing env file can never silently
   build a broken release.
5. **Point Node.js at the app** — Websites & Domains → **Node.js**:

   | Setting | Value |
   |---|---|
   | Application Root | the app directory (e.g. `httpdocs`) |
   | **Document Root** | `<app>/public` — never the project root |
   | Application Startup File | `server.js` |
   | Node.js version | **24** (the deploy script pins `/opt/plesk/node/24/bin`) |
   | Environment | `NODE_ENV=production` |

   Why Document Root must be `public`: Passenger then serves only static
   assets from `public/`; all source, `.env`, the SQLite file and uploaded
   files stay outside the webroot and are unreachable by URL.
6. **First deploy**: press **Update** (or **Pull / Deploy**) once in the Plesk
   Git panel — Plesk pulls the code and then runs `scripts/deploy.sh`
   automatically (install → schema → seed → build → restart). Nothing to do
   on SSH.

### Run as the domain system user

Plesk executes deployment actions as the subscription's system user, so all
files and DB operations happen with that user. If you ever run
`scripts/deploy.sh` manually **as root**, the script detects it and
re-executes itself as the owner of the project directory (override with
`DEPLOY_USER=<username>`), so files never end up root-owned.

## 2. What `scripts/deploy.sh` guarantees

- **No git operations.** Pull/checkout belong to Plesk; the script is
  CWD-independent (it resolves its own location, so it works from any
  directory, from Plesk hooks, or via SSH).
- **Strict Node.js 24** — `/opt/plesk/node/24/bin` must exist, otherwise the
  script fails with instructions (install the version in Websites & Domains →
  Node.js).
- **Fail fast, named steps** — every step is announced (`[3/6] prisma db
  push`) and a failure aborts the run with the failing step and cause.
- **Prisma provider derived from `DATABASE_URL`** — the tracked
  `schema.prisma` is never modified locally, so Plesk pulls can never
  collide with a hand-patched provider (details in §3).
- **Idempotent seed, PATH-independent** — `prisma db seed` uses upserts;
  re-running every deploy is safe. The seed runs `tsx` from the
  project-local `node_modules/.bin/tsx` (declared in package.json), and
  `tsx` lives in **dependencies** — so seeding survives production-only
  installs and servers where `node_modules/.bin` is not on PATH.
- **Install scripts allow-listed** — npm 12 blocks dependency lifecycle
  scripts by default. The repo carries a committed `allowScripts` map in
  package.json approving exactly the four packages that need them
  (`@prisma/client`, `@prisma/engines`, `esbuild`, `prisma`). `npm ci` on
  the server picks this up automatically — nothing to configure there.
- **Restart signal** — touches `tmp/restart.txt`, Passenger's restart
  mechanism for Plesk Node.js apps.

> **Never use the Node.js panel “NPM install” button for updates.** With
> `NODE_ENV=production` it performs a production-only install and prunes
> devDependencies (prisma CLI, typescript, tailwind…) — the app builds on
> the server, so those are deploy-time requirements. That is exactly what
> produced the `ENOENT: tsx prisma/seed.ts` deploy failure. The deploy
> script installs with `npm ci --include=dev`, which overrides any such
> setting — always press **Update** in Plesk → Git instead.

## 3. Database: SQLite (test) vs PostgreSQL (production)

The pipeline picks the Prisma provider **automatically** from `DATABASE_URL`
— never edit `provider` in `schema.prisma` by hand on the server (Prisma does
not support `provider = env("…")`, so the script derives instead):

- `file:…` → the committed SQLite schema is used as-is.
- `postgresql://…` → the script writes a **gitignored**
  `prisma/schema.deploy.prisma` (`provider = "postgresql"`) from the tracked
  schema and runs generate + db push against it.

To switch to PostgreSQL:

1. Create the database + user on the server (Plesk → Databases).
2. `.env`: `DATABASE_URL="postgresql://USER:PASS@localhost:5432/DBNAME?schema=public"`.
3. Press **Update** in Plesk → Git (or run `bash scripts/deploy.sh` via SSH
   once) — the derived schema is regenerated and applied on this run.

The deploy log shows which schema was used
(`prisma db push (schema: prisma/schema.deploy.prisma)` for Postgres);
`/admin/health` also reports the detected database type.

## 4. Verify

- App URL shows the landing page.
- Log in with the seeded admin → `/admin/health` shows DB + storage OK.
- Create a test user, run the wizard, build a site, open the preview link.
- `/admin/system` shows *up to date* and the current commit.

## Forgot the admin password?

`prisma db push` creates the schema but does **not** create the admin user —
the admin (and demo data) only exist after the seed step (which the deploy
script always runs). If login fails with the seeded credentials, or you need
recovery, use the standalone script (works on SQLite and PostgreSQL):

```bash
npx tsx scripts/reset-admin.ts admin@siteforge.dev 'NewStrongPass!'          # reset password
npx tsx scripts/reset-admin.ts admin@siteforge.dev 'NewStrongPass!' --create # create admin if missing
```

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
- **Backups**: back up `prisma/dev.db` (or the Postgres dump), `storage/`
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
   at any time):
   ```bash
   cd /var/www/vhosts/<domain>/httpdocs
   bash scripts/deploy.sh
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
