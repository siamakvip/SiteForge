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

## Switching to PostgreSQL (recommended before real users)

1. Create the database + user on the server (Plesk → Databases).
2. In `prisma/schema.prisma`: change `provider = "sqlite"` → `provider = "postgresql"`.
   (Optionally convert the commented String enum fields to real Prisma enums —
   values are already normalized app-side.)
3. `.env`: `DATABASE_URL="postgresql://USER:PASS@localhost:5432/DBNAME?schema=public"`.
4. Recreate the schema and seed:
   ```bash
   npx prisma db push        # or: npx prisma migrate deploy once migrations exist
   npm run seed
   npm run build
   ```
5. Restart the app in Plesk.

## Operations notes

- **Jobs**: builds run in-process (fire-and-forget). Restarting the app mid-build
  can leave a job stuck in RUNNING — check `/admin/jobs` and re-trigger from the
  site's plan page. The queue interface is BullMQ-ready; a Redis worker is the
  production hardening step.
- **Backups**: back up `prisma/dev.db` (or the Postgres dump) and `storage/`.
- **Logs**: `log/` under the app root via Passenger; watch for AI gateway errors.
- **Updates**:
  ```bash
  git fetch && git checkout dev && git pull
  npm ci && npx prisma db push && npm run build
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
3. `npx prisma db push`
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
npm ci && npx prisma db push && npm run build
```

then restart the app in Plesk (or `touch tmp/restart.txt`).

## Roadmap to production (cloud)

PostgreSQL + Redis/BullMQ worker + real payment module (the billing service
already has a provider seam behind `Setting.mockPayment`), custom domains with
Let's Encrypt, and CDN in front of `public/` assets.
