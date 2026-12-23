# Operations Runbook — Job Queue & Observability (Phase 3)

Every build/plan job goes through the **PG table queue** (`BuildJob` rows are
the queue). No Redis is required; a standalone worker is optional. This page
is the operational manual: modes, health signals, stuck jobs, sweeps, and the
AI ledger retention.

## 1. Modes (`JOB_WORKER`)

| Mode     | Who executes jobs                                  | Use when |
|----------|----------------------------------------------------|----------|
| `inline` *(default)* | the web process runs a worker loop (concurrency `JOB_CONCURRENCY`, default 2) | shared Plesk/Passenger hosting, single instance — works everywhere |
| `external` | only `npm run worker` (a separate long-lived process) executes jobs | VPS/container where you can run a daemon; web processes stay request-only |
| `off`    | nobody (boot sweep still runs)                     | CI boot, maintenance |

Claims use `SELECT … FOR UPDATE SKIP LOCKED`, so **inline and external
workers can run side by side** during a transition — no double execution.

```bash
# external worker (graceful SIGTERM: stops claiming, drains ≤10s)
npm run worker
```

## 2. What the queue guarantees

- **Transactional enqueue** — the "one job at a time" guard, the job row and
  the site status flip commit in a single transaction guarded by a per-site
  advisory lock (`pg_advisory_xact_lock`). Two concurrent requests can never
  both start a build for the same site.
- **Heartbeats** — the executing worker refreshes `heartbeatAt` every
  `JOB_HEARTBEAT_MS` (default 20s).
- **Crash transparency** — a RUNNING row whose heartbeat is older than
  `JOB_STALE_MS` (default 120s) is an orphan. The sweep (boot + every
  `JOB_SWEEP_INTERVAL_MS`, default 60s, plus the admin endpoint) settles it:
  - attempts remain → back into the queue with exponential backoff
    (`JOB_BACKOFF_MS` base: 15s → 30s → 60s…, cap 5 min);
  - attempts exhausted → `FAILED` with `ORPHAN_SWEPT`, site returned to a
    retryable state (build sites → `FAILED`; planning sites with existing
    content → previous status).
- **Retries are transport-only** — AI API timeout/5xx/DNS/network errors are
  retried; deterministic failures (`AI_OUTPUT_INVALID`, `QUOTA_EXCEEDED`,
  `PAGES_COVERAGE_FAILED`, …) fail immediately and transparently.
- **AI timeout policy** — every real API call is bounded by
  `Setting.aiTimeoutMs` (default 120s, admin-editable). On timeout the call is
  a transport failure: mock fallback / job retry — a slow model can never
  wedge a worker slot forever.

## 3. Daily operations

### Health page (`/admin/health`)

The **Job queue** section shows: worker mode, queued (ready + in backoff),
running, **stuck (no heartbeat)**, done/failed counts over 24h, avg/P95
duration, last sweep, and the AiCall ledger purge state.

- `Stuck > 0` → the health check turns amber. Press **Run orphan sweep**
  (or `curl -X POST …/api/admin/jobs/sweep` as an admin). The sweep is idempotent.
- Sustained growth of `Failed (24h)` → check the structured log
  (`"level":"error"`, `module":"queue"` / `"ai-gateway"` / `"plan-runner"`)
  for the failing code before touching anything.

### Stuck job triage

1. `/admin/jobs` → find the RUNNING job; open its technical log.
2. `heartbeatAt` fresh? → it is genuinely executing (a real model call can
   take minutes) — wait.
3. Heartbeat stale (>2 min) → the worker died. Run the sweep. The job either
   re-enters the queue or becomes `ORPHAN_SWEPT` — both visible in the log.
4. Repeated `ORPHAN_SWEPT` on deploy → the restart window is shorter than
   `JOB_STALE_MS` is long; that is fine (jobs recover on the next boot), but
   consider running `JOB_WORKER=external` so builds survive web restarts.

### Worker restart

```bash
# inline mode: restart the app itself (Passenger: touch tmp/restart.txt)
# external mode:
systemctl restart siteforge-worker        # example unit wrapping npm run worker
```

On boot every process runs a sweep first, so a restart never leaves an
orphaned RUNNING row behind (Phase 3 acceptance 1).

## 4. AI call ledger retention

`AiCall` rows older than `AI_LEDGER_RETENTION_DAYS` (default 90) are deleted
by a daily in-sweep purge (`last purge` on the health page shows the count).
Mock-provider rows are bookkeeping only and never consume user quota; the
purge is provider-blind on purpose.

## 5. Configuration reference

| Env var | Default | Meaning |
|---|---|---|
| `JOB_WORKER` | `inline` | `inline` / `external` / `off` |
| `JOB_POLL_MS` | `1000` | claim poll interval |
| `JOB_STALE_MS` | `120000` | heartbeat age that marks a RUNNING row orphaned |
| `JOB_HEARTBEAT_MS` | `20000` | heartbeat cadence while executing |
| `JOB_CONCURRENCY` | `2` | parallel job slots per worker process |
| `JOB_SWEEP_INTERVAL_MS` | `60000` | periodic sweep cadence |
| `JOB_BACKOFF_MS` | `15000` | retry backoff base (exponential, cap 5 min) |
| `AI_LEDGER_RETENTION_DAYS` | `90` | AiCall ledger retention |
| `LOG_FORMAT` / `LOG_LEVEL` | `json`/`info` (prod) | structured log shape/threshold |

## 6. Acceptance mapping (roadmap Phase 3)

| Criterion | Proof |
|---|---|
| 1. kill during build → no orphan after restart+sweep | boot sweep + `scripts/e2e-phase3.mjs` section C |
| 2. 10 concurrent builds, web responsive | `scripts/e2e-phase3.mjs` section A (reports wall time + max `/api/auth/me` latency) |
| 3. S1–S4 automated in CI | CI runs `e2e-phase1/2/3` on every push (see `.github/workflows/ci.yml`) |
| 4. fake-server gateway test: mock fallback only on transport errors; invalid JSON = `AI_OUTPUT_INVALID` | `scripts/e2e-phase3.mjs` section D |
| 5. regression | phase1/phase2 smokes stay green |

## 7. Management essentials (soft delete + per-user limits)

### Soft delete — what "delete" really does

Deleting a site (owner: `DELETE /api/sites/{id}`; admin: sites panel) is
**soft**: `Site.status → DELETED`, `deletedAt` stamped, `published → false`.
Nothing is removed — spec, versions, chat, media assets and job history all
stay, so the site is restorable from `/admin/sites` (Restore button).

Effects to remember when debugging "where did the site go":

- The **owner** loses all access instantly — every owner route and the
  preview return `SITE_NOT_FOUND`/404 (`getSiteForOwnerOrAdmin` hides
  DELETED sites from non-admins).
- The site **stops counting** toward the owner's plan site limit, dashboard
  stats and the admin users table (`_count` filters `status != DELETED`).
- **Queued** build/plan jobs are cancelled at delete time
  (`resultJson = { error: "SITE_DELETED" }`). A job already **RUNNING**
  finishes but its result is discarded without a version commit or status
  flip (`runner.ts` / `plan-runner.ts` deleted-site guards) — a late job can
  never resurrect a deleted site.
- Publishing a deleted site is refused (`SITE_DELETED`); restore first.

Restore (admin-only): `PATCH /api/admin/sites { siteId, action: "restore" }`
→ status `READY` (spec exists) or `DRAFT` (plan never finished), `deletedAt`
cleared, still unpublished — republishing is a deliberate act.

### Per-user limits (admin overrides)

`/admin/users → click a user → Limits & credits`:

| Field | Column | NULL means |
|---|---|---|
| Free sites | `User.sitesLimitOverride` | follow the active plan `sitesLimit` |
| AI tokens / month | `User.tokenQuotaOverride` | follow the active plan `agentTokenQuota` |

- One source of truth: `billing.getEffectiveLimits(userId)` — used by site
  creation, the gateway quota gate and the usage dashboard alike. Overrides
  take effect immediately, no restart.
- `0` is legal (e.g. block new sites without suspending). Negative /
  non-integer values are refused (`INVALID_LIMIT`).
- API: `PATCH /api/admin/users { userId, action: "setLimits", sitesLimit,
  tokenQuota }` — send `null` to clear an override ("Use plan" button).

### Acceptance proof

`npm run smoke:management` (`scripts/e2e-management.mjs`) — 39 checks across
owner/admin soft delete, restore, guard rails (no build/publish/chat on
deleted sites, queued jobs cancelled) and per-user overrides (effective
values, negative refused, clear → back to plan).
