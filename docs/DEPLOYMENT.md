# Deployment — test server (Plesk + Node.js/Passenger)

This guide sets the `dev` branch up on a Plesk test server. Zero external
services are required: SQLite works out of the box for testing; PostgreSQL is
the documented production target.

## 1. Get the code

```bash
cd /var/www/vhosts/yourdomain.com/
git clone -b dev https://github.com/siamakvip/SiteForge.git siteforge
cd siteforge
```

## 2. Configure environment

```bash
cp .env.example .env
openssl rand -base64 48        # paste as AUTH_SECRET
nano .env                      # keep DATABASE_URL="file:./dev.db" for the test server
```

## 3. Build

```bash
npm ci
npx prisma db push
npm run seed                   # demo users + showcase; CHANGE the passwords below
npm run build
```

> Security: immediately log in as admin and change the seeded password, or
> edit `prisma/seed.ts` before running it.

## 4. Plesk application setup

In **Plesk → Node.js** for the subscription:

| Setting | Value |
|---|---|
| Application Root | `siteforge` (the clone directory) |
| **Document Root** | `siteforge/public` — never the project root |
| Application Startup File | `server.js` |
| Node.js version | 20+ (22 recommended) |
| Environment | `NODE_ENV=production` |

Then click **NPM install** and **Restart app** in the Plesk Node.js panel.

Why Document Root must be `public`: Passenger then serves only static assets
from `public/`; all source, `.env`, the SQLite file and uploaded files stay
outside the webroot and are unreachable by URL. The app itself handles every
request through `server.js`.

## 5. Verify

- App URL shows the landing page.
- Log in with the seeded admin → `/admin/health` shows DB + storage OK.
- Create a test user, run the wizard, build a site, open the preview link.

## Forgot the admin password?

`npx prisma db push` creates the schema but does **not** create the admin user
— the admin (and demo data) only exist after `npm run seed`. If login fails
with the seeded credentials, run the seed first; it is idempotent (upsert).

For password recovery (or creating the first admin) there is a standalone
recovery script that works on both SQLite and PostgreSQL:

```bash
npx tsx scripts/reset-admin.ts admin@siteforge.dev 'NewStrongPass!'          # reset password
npx tsx scripts/reset-admin.ts admin@siteforge.dev 'NewStrongPass!' --create # create admin if missing
```

Once logged in, change email/password any time from **Dashboard → Settings**
(self-service, no SSH needed).

## Switching to PostgreSQL (recommended before real users)

The deployment pipeline picks the Prisma provider **automatically** from
`DATABASE_URL` — never edit `provider` in `schema.prisma` by hand on the
server. A manual edit collides with the repo on every `git pull` (Prisma
does not support `provider = env("…")`, so we derive instead):

1. Create the database + user on the server (Plesk → Databases).
2. `.env`: `DATABASE_URL="postgresql://USER:PASS@localhost:5432/DBNAME?schema=public"`.
3. `bash scripts/deploy.sh` — when the URL starts with `postgres` it
   generates a **gitignored** `prisma/schema.deploy.prisma`
   (`provider = "postgresql"`), runs `db push` + client generation against
   it, then builds. The tracked `schema.prisma` stays untouched, so pulls
   never conflict.
4. Seed once (idempotent): `npm run seed`. Restart the app in Plesk.

To verify which schema was used, check the deploy log line
`prisma db push (schema: …)` — or in the app, `/admin/health` shows the
detected database type.

## Operations notes

- **Jobs**: builds run in-process (fire-and-forget). Restarting the app mid-build
  can leave a job stuck in RUNNING — check `/admin/jobs` and re-trigger from the
  site's plan page. The queue interface is BullMQ-ready; a Redis worker is the
  production hardening step.
- **Media library (stock / AI images)**: images are cached under
  `uploads/media/…` (content-addressed) and served through `/api/media/<id>`.
  Provider keys live in `/admin/settings` → "Stock images": Openverse works
  keyless (register free client credentials for reliable limits — the
  anonymous quota is very small), an optional free Pixabay key adds a second
  source. Pexels is not configurable right now because Pexels paused new API
  key issuance (Dec 2026). AI image generation uses the AI gateway settings
  (optional image endpoint + model, default `{aiBaseUrl}/images/generations`
  with `glm-image`). **Back up `uploads/` together with the database** — the
  `Asset` rows reference files in it.
- **Backups**: back up `prisma/dev.db` (or the Postgres dump), `storage/` and
  `uploads/`.
- **Logs**: `log/` under the app root via Passenger; watch for AI gateway errors.
- **Updates**: just `bash scripts/deploy.sh` — the script itself resets any
  stale `schema.prisma` patch, pulls (`--ff-only`, branch override with
  `DEPLOY_BRANCH`), installs, pushes the schema and builds (see the Updates
  section below).

## Updates

Primary path = **the standard Plesk pipeline** (pull + deploy script). The
in-app updater stays as a status page / no-SSH fallback — see below.

### One-time pipeline setup (do this once, rely on it forever)

Goal: Plesk owns the code directory and the pull; the repo's deploy script
owns everything after the pull. After this setup, updating = one click
(**Update** in Plesk → Git) or zero clicks (enable auto-update in the repo
settings).

Important Plesk behavior: a Git extension repository is its own managed
working copy. It does participate in SSH `git log`/`git status`, but you
should **not** run manual SSH pulls against it — Plesk tracks state (head,
branch, history) itself and a manual pull can desync it. Read-only git
commands are fine.

1. **Back up** (from the current app directory): `.env`, the database
   (`prisma/dev.db` or a Postgres dump) and `storage/`.
2. **Clear the target directory.** Rename the old app dir (e.g.
   `mv httpdocs httpdocs.old`). The Git extension needs a clean directory to
   clone into — this is the step that prevents the "Plesk UI says updated but
   the SSH tree is stale" mismatch.
3. **Create the Git repository in Plesk** — Websites & Domains → Git →
   Add repository:
   - Repository type: **Remote Git hosting**
   - Remote URL: `https://github.com/siamakvip/SiteForge.git` (public repo,
     no credentials needed)
   - Branch: `dev`
   - Target directory: the original app path (e.g. `httpdocs`)

   Plesk clones into it immediately.
4. **Restore the backups** into the new directory: `.env` (+ DB/storage files
   if this is a migration, not a fresh start).
5. **Point Node.js at the app** — Websites & Domains → Node.js:
   Application Root = the app directory, Document Root = `<app>/public`,
   Application Startup File = `server.js`, `NODE_ENV=production`.
6. **First deploy** (SSH, once):
   ```bash
   cd /var/www/vhosts/<domain>/httpdocs
   bash scripts/deploy.sh
   ```
   The script auto-detects Plesk's Node and runs `git pull` → `npm ci` →
   `prisma db push` (schema derived from `DATABASE_URL`) → `npm run build` →
   `touch tmp/restart.txt`. For a fresh database also run
   `npm run seed` once. If Plesk's Git task already pulled before deploy
   actions run, that is fine — the second pull is a no-op; to skip it set
   `DEPLOY_SKIP_PULL=1`.
7. **Wire deploy actions** — in the Plesk Git repository settings, add to
   **Additional deploy actions**:
   ```
   bash scripts/deploy.sh
   ```
   Now every pull is followed by install + db push + build + restart.
8. **Verify**: the site loads; `/admin/system` shows *up to date* and the
   current commit matches `git log --oneline -1`.

From then on the update flow is: Plesk → Git → **Update** (or auto-update),
and nothing else. If the Git task ever fails, inspect via SSH
(`git status --short`) or re-clone from scratch — but that should be rare.

### A) Manual pipeline (fallback, SSH)

For when the Git extension is not available or its task fails:

1. **Pull + deploy in one command** (idempotent, auto-detects Plesk's Node):
   ```bash
   cd /var/www/vhosts/<domain>/httpdocs
   bash scripts/deploy.sh
   ```
   It does: reset any stale `schema.prisma` patch → `git pull --ff-only origin dev`
   → `npm ci` → `npx prisma db push --schema <derived>` → `npm run build` →
   `touch tmp/restart.txt` (Passenger restarts by itself).
2. Verify: `git log --oneline -1` shows the new commit and `/admin/system`
   reports *up to date*.

> Important: the build (`npm run build`) is what actually ships a new version
> — a `git pull` alone changes nothing for Passenger.

### B) In-app updater (fallback, no SSH)

Open `/admin/system` as an admin. The page always shows **current vs remote
commit** (whether the deployment is behind). Pressing **Update now** runs the
same pipeline as `deploy.sh` in-process (reset schema patch → git pull
--ff-only → npm ci → prisma db push with the schema auto-derived from
DATABASE_URL → next build → restart signal), streaming output to a live
log. Requirements: git checkout of the public repo (no credentials needed —
repo is public). You do NOT need a manually clean work tree — the pipeline
resets the schema file itself; any other local change still blocks the pull.

Use this when you have no SSH handy; prefer path A on shared hosting (build
memory/time limits are friendlier outside the Passenger process).

## Roadmap to production (cloud)

PostgreSQL + Redis/BullMQ worker + real payment module (the billing service
already has a provider seam behind `Setting.mockPayment`), custom domains with
Let's Encrypt, and CDN in front of `public/` assets.
