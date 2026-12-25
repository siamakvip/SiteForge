#!/usr/bin/env bash
# SiteForge — Plesk Git Deployment post-deployment script (production).
#
# ROLE
#   Runs as a Plesk "Additional deployment action". Plesk owns ALL git
#   operations (clone/pull/checkout). This script contains NO git commands
#   and does not need a .git directory — it only builds and restarts the
#   files Plesk placed into the document root.
#
# DATABASE
#   PostgreSQL ONLY. prisma/schema.prisma (provider = "postgresql") is the
#   committed production truth; DATABASE_URL must be postgresql:// or
#   postgres://. There is no SQLite fallback — a mismatch fails the deploy
#   with a clear error before Prisma runs anything.
#
# USER
#   Everything runs as the Plesk domain system user `burya` (group `psacln`).
#   If invoked as root, the script repairs build-artifact ownership only
#   where needed and re-executes itself as `burya` — npm/prisma/seed/next
#   never run as root. Override the user with DEPLOY_USER for non-standard
#   setups.
#
# DATA SAFETY
#   Schema sync (step 7) never deletes data: `prisma db push` runs without
#   --accept-data-loss; when it refuses on potential data loss (legacy
#   columns/tables left by an older deployment), scripts/db-sync.ts applies
#   ONLY the additive statements (from prisma migrate diff of the committed
#   schema — real types/defaults, nothing guessed) and leaves every legacy
#   object untouched. No --force-reset, no drops, no overwriting of .env or
#   uploaded data.
#
# STEPS (fail fast — the first failing step aborts)
#   1/10  project directory (fixed Plesk document root)
#   2/10  Node.js 24 (pinned /opt/plesk/node/24/bin)
#   3/10  execution user (burya, never root)
#   4/10  environment validation (.env, single DATABASE_URL, PostgreSQL)
#   5/10  npm ci (includes devDependencies — the app builds on the server)
#   6/10  prisma generate (PostgreSQL client)
#   7/10  schema sync via scripts/db-sync.ts (additive-only, P2022 gate)
#   8/10  seed (only when the database is actually uninitialized)
#   9/10  next build
#   10/10 Passenger restart signal (tmp/restart.txt — Plesk's mechanism)

set -Eeuo pipefail

# ---- [1/10] project directory (fixed, CWD-independent) ----------------------
# The script resolves its own real location (through symlinks), so it works
# no matter where the caller's shell happens to be.
SOURCE="${BASH_SOURCE[0]:-$0}"
while [ -L "$SOURCE" ]; do
  DIR="$(cd -P "$(dirname "$SOURCE")" && pwd)"
  SOURCE="$(readlink "$SOURCE")"
  case "$SOURCE" in /*) ;; *) SOURCE="$DIR/$SOURCE" ;; esac
done
APP_DIR="$(cd -P "$(dirname "$SOURCE")/.." && pwd)"
EXPECTED_APP_DIR="/var/www/vhosts/burya.ir/httpdocs"
if [ "${DEPLOY_APP_DIR:-}" != "$APP_DIR" ] && [ "$APP_DIR" != "$EXPECTED_APP_DIR" ]; then
  echo "!! DEPLOYMENT FAILED — step: 1/10 project directory" >&2
  echo "   this script lives in $APP_DIR but the Plesk document root is" >&2
  echo "   $EXPECTED_APP_DIR. Run it from the deployed copy, or set" >&2
  echo "   DEPLOY_APP_DIR=$APP_DIR explicitly if the path really changed." >&2
  exit 1
fi
cd "$APP_DIR"

STEP=""

fail() {
  echo "" >&2
  echo "!! DEPLOYMENT FAILED — step: ${STEP:-unknown}" >&2
  echo "   $1" >&2
  exit 1
}

ok() { echo "   ✓ $1"; }

# Credentials guard: masks user:password@ in any postgres URL that could
# leak through tool output.
redact() { sed -E 's#(postgres(ql)?://)[^@[:space:]]+@#\1***@#g'; }

trap 'fail "command failed (line $LINENO). Fix the cause above and re-run: bash scripts/deploy.sh"' ERR

# ---- [2/10] Node.js 24 (pinned) ---------------------------------------------
STEP="2/10 Node.js 24"
NODE_HOME="${DEPLOY_NODE_HOME:-/opt/plesk/node/24}"
if [ ! -x "$NODE_HOME/bin/node" ]; then
  fail "Node.js 24 not found at $NODE_HOME/bin/node.
   Install Node.js 24 in Plesk (Websites & Domains → Node.js), then re-run."
fi
export PATH="$NODE_HOME/bin:$PATH"
case "$(node -v)" in
  v24*) ;;
  *) fail "$NODE_HOME/bin/node reports '$(node -v)' — expected a v24.x runtime." ;;
esac
echo "==> [2/10] Node.js 24 — $(node -v) at $(command -v node)"

# ---- [3/10] execution user (burya, never root) -------------------------------
STEP="3/10 execution user"
DOMAIN_USER="${DEPLOY_USER:-burya}"
DOMAIN_GROUP="psacln"

if ! id "$DOMAIN_USER" >/dev/null 2>&1; then
  fail "system user '$DOMAIN_USER' does not exist on this host.
   Run the script as the Plesk domain system user, or set DEPLOY_USER."
fi

if [ "$(id -u)" = "0" ]; then
  # Root must never build. Repair build-artifact ownership ONLY where a past
  # root run left wrong owners (this is what caused the historical
  # "EACCES: permission denied, unlink '.next/…'" failures), then re-execute
  # as the domain user. No broad chown, no chmod 777, and on the normal path
  # (Plesk runs this as burya) none of this ever executes.
  for ARTIFACT in node_modules .next tmp; do
    if [ -d "$ARTIFACT" ] && [ -n "$(find "$ARTIFACT" -not -user "$DOMAIN_USER" -print -quit 2>/dev/null)" ]; then
      echo "==> [3/10] repairing ownership of $ARTIFACT (left by a root run)"
      chown -R "$DOMAIN_USER:$DOMAIN_GROUP" "$ARTIFACT"
    fi
  done
  echo "==> [3/10] invoked as root — re-executing as '$DOMAIN_USER' (npm/prisma/next never run as root)"
  if command -v runuser >/dev/null 2>&1; then
    exec runuser -u "$DOMAIN_USER" -- /bin/bash "$SOURCE" "$@"
  elif command -v sudo >/dev/null 2>&1; then
    exec sudo -H -u "$DOMAIN_USER" /bin/bash "$SOURCE" "$@"
  fi
  fail "neither runuser nor sudo is available — log in as '$DOMAIN_USER' and run this script directly."
fi

CURRENT_USER="$(id -un)"
if [ "$CURRENT_USER" != "$DOMAIN_USER" ]; then
  fail "running as '$CURRENT_USER' but the domain system user is '$DOMAIN_USER'.
   All npm/prisma/seed/build operations must run as '$DOMAIN_USER'
   (Plesk deployment actions already do)."
fi
echo "==> [1/10] project directory — $APP_DIR"
echo "==> [3/10] execution user — $CURRENT_USER ($(id -gn), uid $(id -u))"
if [ "$(id -gn)" != "$DOMAIN_GROUP" ]; then
  echo "   note: primary group is $(id -gn), expected $DOMAIN_GROUP — continuing" >&2
fi

# ---- [4/10] environment validation (PostgreSQL only, no fallback) ------------
STEP="4/10 environment validation"
ENV_FILE="$APP_DIR/.env"
[ -f "$ENV_FILE" ] || fail ".env not found in $APP_DIR.
   Create it from .env.example (PostgreSQL DATABASE_URL + AUTH_SECRET)."

# Exactly one DATABASE_URL definition (a duplicate silently wins or loses
# depending on the loader and has caused mysterious mismatches before).
DB_LINES="$(grep -Ec '^[[:space:]]*(export[[:space:]]+)?DATABASE_URL=' "$ENV_FILE" || true)"
if [ "$DB_LINES" -eq 0 ]; then
  fail ".env has no DATABASE_URL line — PostgreSQL connection is mandatory."
fi
if [ "$DB_LINES" -gt 1 ]; then
  fail ".env defines DATABASE_URL ${DB_LINES} times — keep exactly ONE definition."
fi

DBURL="$(grep -E '^[[:space:]]*(export[[:space:]]+)?DATABASE_URL=' "$ENV_FILE" | head -1 \
  | sed -E 's/^[[:space:]]*(export[[:space:]]+)?DATABASE_URL=//' \
  | sed -E "s/^\"//; s/\"$//; s/^'//; s/'$//" | tr -d '\r')"
case "$DBURL" in
  postgresql://*|postgres://*) ;;
  *) fail "DATABASE_URL must start with postgresql:// or postgres:// — deployment is PostgreSQL-only
   (no SQLite fallback). Current value starts with: $(printf '%s' "$DBURL" | cut -c1-12)…" ;;
esac

# Split-brain guard: if the action's environment ALREADY carries a
# DATABASE_URL (e.g. injected by the Plesk Node.js app panel) that differs
# from .env, the Prisma steps would sync the .env database while the running
# app (process env overrides .env files in Next.js) talks to the other one —
# the exact mismatch that surfaces as P2022 "column does not exist" on pages
# that are actually fine locally. Fail loudly instead of guessing.
if [ -n "${DATABASE_URL:-}" ] && [ "$DATABASE_URL" != "$DBURL" ]; then
  fail "DATABASE_URL is already set in this environment and DIFFERS from .env:
   environment: $(printf '%s' "$DATABASE_URL" | redact)
   .env:        $(printf '%s' "$DBURL" | redact)
   Prisma steps and the running app must use ONE database. Align them —
   either remove DATABASE_URL from the Plesk Node.js app env vars (so the
   app reads .env like the deploy steps do), or update .env to the same
   value — then re-run: bash scripts/deploy.sh"
fi

# The committed schema must stay PostgreSQL — this guard catches an
# accidental checkout of an old SQLite-based revision.
SCHEMA="prisma/schema.prisma"
[ -f "$SCHEMA" ] || fail "prisma/schema.prisma not found."
grep -Eq '^[[:space:]]*provider[[:space:]]*=[[:space:]]*"postgresql"' "$SCHEMA" \
  || fail "prisma/schema.prisma does not declare provider = \"postgresql\".
   The repo's production schema must remain PostgreSQL — no SQLite fallback."

# Prisma gives a pre-existing process/env variable priority over .env (the
# Plesk Node.js panel can inject app env vars into the action's shell). All
# prisma/seed steps MUST see exactly the validated .env value:
export DATABASE_URL="$DBURL"
echo "==> [4/10] environment — .env OK (single DATABASE_URL, PostgreSQL), schema provider = postgresql"

# ---- [5/10] dependencies ------------------------------------------------------
STEP="5/10 npm ci"
echo "==> [5/10] npm ci --include=dev (the app builds on the server)"
# Never install this app with the Plesk Node.js panel "NPM install" button:
# with NODE_ENV=production it prunes devDependencies (prisma CLI, tsx…),
# which historically caused "ENOENT: tsx prisma/seed.ts". --include=dev also
# overrides any omit=dev in .npmrc / environment.
#
# npm ≥ 11.5 blocks dependency install scripts until they are approved.
# The approved list lives in package.json#allowScripts (esbuild, prisma,
# @prisma/engines, @embedded-postgres/linux-x64) — npm ci runs them
# automatically from it. If a NEW dependency ever ships an install script,
# npm ci stops here; approve it with `npm approve-scripts <pkg>` locally,
# commit the allowScripts change, and re-deploy.
npm ci --include=dev --no-audit --no-fund
PRISMA="./node_modules/.bin/prisma"
TSX="./node_modules/.bin/tsx"

# ---- [6/10] Prisma Client (PostgreSQL) ----------------------------------------
STEP="6/10 prisma generate"
echo "==> [6/10] prisma generate (provider: postgresql)"
[ -x "$PRISMA" ] || fail "Prisma CLI not found at $PRISMA — npm ci did not
   install devDependencies (omit=dev somewhere?) or the install failed."
"$PRISMA" generate --schema "$SCHEMA"
[ -d src/generated/prisma ] || fail "Prisma Client was not generated
   (src/generated/prisma missing) — check the generate output above.
   (Prisma 7 generates into src/generated/prisma, configured by the
   generator block in prisma/schema.prisma.)"
ok "Prisma Client generated (src/generated/prisma, provider: postgresql)"

# ---- [7/10] schema sync (data-safe, additive-only) -----------------------------
STEP="7/10 prisma db push"
echo "==> [7/10] schema sync via scripts/db-sync.ts (additive-only — never deletes data)"
# db-sync.ts: 1) plain `prisma db push` (in sync → no-op, additive →
# applied); 2) if push refuses on potential data loss (legacy leftovers of
# an older deployment), it diffs the live DB against the schema and applies
# ONLY the additive statements — destructive ones are printed and skipped,
# never executed; 3) verifies through the app's own Prisma Client (the
# P2022 gate: Showcase.kind must be readable or the deploy stops here).
# The REAL Prisma output is always printed and saved to
# tmp/last-db-sync.log — no more opaque "command failed" lines.
[ -x "$TSX" ] || fail "tsx not found at $TSX — npm ci --include=dev restores it.
   (step 7 runs scripts/db-sync.ts through the project-local tsx.)"
"$TSX" scripts/db-sync.ts
ok "schema synced + verified with the app's Prisma Client (data preserved)"

# ---- [8/10] seed (only when actually needed) -----------------------------------
STEP="8/10 seed"
echo "==> [8/10] seed (runs only if the database is uninitialized)"
[ -x "$TSX" ] || fail "tsx not found at $TSX — run: bash scripts/deploy.sh
   (npm ci --include=dev restores it). Seed uses the project-local binary,
   not the server PATH."
"$TSX" scripts/seed-if-needed.ts

# ---- [9/10] build ---------------------------------------------------------------
STEP="9/10 next build"
echo "==> [9/10] npm run build (as $CURRENT_USER — the user Plesk runs the app with)"
npm run build

# ---- [10/10] restart -------------------------------------------------------------
STEP="10/10 Passenger restart"
echo "==> [10/10] Passenger restart signal (tmp/restart.txt)"
mkdir -p tmp
touch tmp/restart.txt

STEP=""
echo ""
echo "==> deploy done at $(date) — user: $CURRENT_USER, db: PostgreSQL, restart signaled"
