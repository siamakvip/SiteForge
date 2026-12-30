// PG table queue (Phase 3, roadmap) — the BuildJob table IS the queue.
//
// Why not BullMQ/Redis (yet): the production host is shared Plesk/Passenger —
// no long-lived worker process and no Redis service. The roadmap explicitly
// allows Plan B ("صف جدول‌محور روی PG") when the deployment environment
// cannot host Redis + a standalone worker. The call sites only ever use this
// module's API, so swapping in BullMQ later means changing THIS file, not the
// platform.
//
// Guarantees:
// - Transactional enqueue: the enqueue decision (guard + create + site status
//   flip) runs inside one DB transaction guarded by a per-site advisory lock,
//   so two concurrent requests can never both pass the "one job at a time"
//   check.
// - Exactly one executor per job: claim via UPDATE … WHERE id = (SELECT …
//   FOR UPDATE SKIP LOCKED) — safe with any number of worker loops (inline
//   and external workers can coexist during the transition).
// - Crash transparency: workers heartbeat their claim; boot/periodic sweep
//   requeues or transparently FAILs orphaned RUNNING rows (ORPHAN_SWEPT).
// - Retry with backoff for transport-level failures only (see policy.ts).

import { randomUUID } from "node:crypto";
import type { Prisma, BuildJob as BuildJobRow, DomainJob as DomainJobRow, JobType } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { log } from "@/lib/logger";
import { backoffMs, decideOrphan, isStaleHeartbeat, isTransientJobError } from "./policy";

// ---------- configuration ----------

function numEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const queueConfig = {
  /** inline: the web process runs the worker loop. external: only scripts/worker.ts runs it. off: neither (CI boot). */
  mode: ((): "inline" | "external" | "off" => {
    const raw = (process.env.JOB_WORKER ?? "inline").toLowerCase();
    return raw === "external" || raw === "off" ? raw : "inline";
  })(),
  pollMs: numEnv("JOB_POLL_MS", 1_000),
  staleMs: numEnv("JOB_STALE_MS", 120_000),
  heartbeatMs: numEnv("JOB_HEARTBEAT_MS", 20_000),
  concurrency: numEnv("JOB_CONCURRENCY", 2),
  sweepIntervalMs: numEnv("JOB_SWEEP_INTERVAL_MS", 60_000),
  backoffMs: numEnv("JOB_BACKOFF_MS", 15_000),
  ledgerRetentionDays: numEnv("AI_LEDGER_RETENTION_DAYS", 90),
};

// ---------- executor registry ----------

export type JobExecutor = {
  execute(job: BuildJobRow): Promise<void>;
  /** Settle the job + site after a non-retryable failure (transparent FAILED). */
  fail(job: BuildJobRow, error: unknown): Promise<void>;
};

const executors = new Map<JobType, JobExecutor>();

/** Called by the runner modules at import time — keeps queue.ts decoupled. */
export function registerJobExecutor(type: JobType, handler: JobExecutor): void {
  executors.set(type, handler);
}

// ---------- domain job queue (Domain Management System) ----------
//
// DomainJob rows ride the SAME worker loop and heartbeat/orphan machinery as
// build jobs, but through their own table + single executor (the runner
// dispatches REGISTER/RENEW/SYNC/NAMESERVERS internally). Keeping the table
// separate leaves the site pipeline's siteId-FK'ed BuildJob untouched.

let domainExecutor: ((job: DomainJobRow) => Promise<void>) | null = null;

/** Called by src/modules/domains/runner.ts at import time. */
export function registerDomainJobExecutor(fn: (job: DomainJobRow) => Promise<void>): void {
  domainExecutor = fn;
}

let dailySweepFn: (() => Promise<boolean>) | null = null;

/** Daily lifecycle sweep hook (registered by domains/runner.ts). */
export function registerDailySweep(fn: () => Promise<boolean>): void {
  dailySweepFn = fn;
}

// ---------- finance job queue (Finance Core) ----------
//
// FinanceJob rows ride the SAME worker loop (third table): PAYMENT_SYNC,
// REFUND_SYNC, ORDER_FULFILL_RETRY, INVOICE_PAST_DUE, RESERVATION_EXPIRE.
// Same SKIP LOCKED claim + heartbeat + backoff semantics as the other queues.

let financeExecutor: ((job: FinanceJobRow) => Promise<void>) | null = null;

export type FinanceJobRow = {
  id: string;
  type: string;
  refId: string | null;
  payloadJson: unknown;
  attempts: number;
  maxAttempts: number;
};

/** Called by src/modules/finance/runner.ts at import time. */
export function registerFinanceJobExecutor(fn: (job: FinanceJobRow) => Promise<void>): void {
  financeExecutor = fn;
}

export async function claimNextFinanceJob(workerId: string): Promise<FinanceJobRow | null> {
  const claimed = await db.$queryRaw<{ id: string }[]>`
    UPDATE "FinanceJob" SET
      "status" = 'RUNNING',
      "lockedAt" = NOW(),
      "lockedBy" = ${workerId},
      "heartbeatAt" = NOW(),
      "attempts" = "attempts" + 1,
      "updatedAt" = NOW()
    WHERE "id" = (
      SELECT "id" FROM "FinanceJob"
      WHERE "status" = 'QUEUED' AND ("runAfter" IS NULL OR "runAfter" <= NOW())
      ORDER BY "createdAt" ASC
      FOR UPDATE SKIP LOCKED
      LIMIT 1
    )
    RETURNING "id"`;
  if (claimed.length === 0) return null;
  return db.financeJob.findUnique({ where: { id: claimed[0].id } });
}

async function heartbeatFinanceJob(jobId: string, workerId: string): Promise<void> {
  await db.financeJob
    .updateMany({
      where: { id: jobId, lockedBy: workerId, status: "RUNNING" },
      data: { heartbeatAt: new Date() },
    })
    .catch(() => undefined);
}

async function releaseFinanceForRetry(job: FinanceJobRow, reason: string): Promise<void> {
  const delay = backoffMs(job.attempts, queueConfig.backoffMs);
  await db.financeJob.update({
    where: { id: job.id },
    data: {
      status: "QUEUED",
      runAfter: new Date(Date.now() + delay),
      lockedAt: null,
      lockedBy: null,
      heartbeatAt: null,
    },
  });
  log.warn("finance", "finance job released for retry", { jobId: job.id, attempt: job.attempts, delayMs: delay, reason });
}

async function runClaimedFinanceJob(job: FinanceJobRow, workerId: string): Promise<void> {
  if (!financeExecutor) {
    await db.financeJob.update({
      where: { id: job.id },
      data: { status: "QUEUED", runAfter: new Date(Date.now() + 2_000), lockedAt: null, lockedBy: null, heartbeatAt: null },
    });
    return;
  }
  const heartbeat = setInterval(() => void heartbeatFinanceJob(job.id, workerId), queueConfig.heartbeatMs);
  try {
    await financeExecutor(job);
    const after = await db.financeJob.findUnique({ where: { id: job.id }, select: { status: true } });
    if (after?.status === "RUNNING") {
      await db.financeJob.update({ where: { id: job.id }, data: { status: "DONE", resultJson: { note: "completed (no result payload)" } } });
    }
  } catch (e) {
    if (job.attempts < job.maxAttempts) {
      await releaseFinanceForRetry(job, errMessage(e));
    } else {
      log.error("finance", "finance job failed permanently", { jobId: job.id, type: job.type, error: errMessage(e) });
      await db.financeJob.update({
        where: { id: job.id },
        data: { status: "FAILED", resultJson: { error: errMessage(e) } },
      }).catch(() => undefined);
    }
  } finally {
    clearInterval(heartbeat);
  }
}

export async function claimNextDomainJob(workerId: string): Promise<DomainJobRow | null> {
  const claimed = await db.$queryRaw<{ id: string }[]>`
    UPDATE "DomainJob" SET
      "status" = 'RUNNING',
      "lockedAt" = NOW(),
      "lockedBy" = ${workerId},
      "heartbeatAt" = NOW(),
      "attempts" = "attempts" + 1,
      "updatedAt" = NOW()
    WHERE "id" = (
      SELECT "id" FROM "DomainJob"
      WHERE "status" = 'QUEUED' AND ("runAfter" IS NULL OR "runAfter" <= NOW())
      ORDER BY "createdAt" ASC
      FOR UPDATE SKIP LOCKED
      LIMIT 1
    )
    RETURNING "id"`;
  if (claimed.length === 0) return null;
  return db.domainJob.findUnique({ where: { id: claimed[0].id } });
}

async function heartbeatDomainJob(jobId: string, workerId: string): Promise<void> {
  await db.domainJob
    .updateMany({
      where: { id: jobId, lockedBy: workerId, status: "RUNNING" },
      data: { heartbeatAt: new Date() },
    })
    .catch(() => undefined);
}

async function releaseDomainForRetry(job: DomainJobRow, reason: string): Promise<void> {
  const delay = backoffMs(job.attempts, queueConfig.backoffMs);
  await db.domainJob.update({
    where: { id: job.id },
    data: {
      status: "QUEUED",
      runAfter: new Date(Date.now() + delay),
      lockedAt: null,
      lockedBy: null,
      heartbeatAt: null,
    },
  });
  log.warn("domains", "domain job released for retry", { jobId: job.id, attempt: job.attempts, delayMs: delay, reason });
}

async function runClaimedDomainJob(job: DomainJobRow, workerId: string): Promise<void> {
  if (!domainExecutor) {
    await db.domainJob.update({
      where: { id: job.id },
      data: { status: "QUEUED", runAfter: new Date(Date.now() + 2_000), lockedAt: null, lockedBy: null, heartbeatAt: null },
    });
    log.warn("domains", "no domain executor registered — released", { jobId: job.id, type: job.type });
    return;
  }
  const heartbeat = setInterval(() => void heartbeatDomainJob(job.id, workerId), queueConfig.heartbeatMs);
  try {
    await domainExecutor(job);
    // Safety net: executors mark DONE themselves; never leave a RUNNING row.
    const after = await db.domainJob.findUnique({ where: { id: job.id }, select: { status: true } });
    if (after?.status === "RUNNING") {
      await db.domainJob.update({ where: { id: job.id }, data: { status: "DONE", resultJson: { note: "completed (no result payload)" } } });
    }
  } catch (e) {
    const transient = isTransientJobError(e);
    if (transient && job.attempts < job.maxAttempts) {
      await releaseDomainForRetry(job, errMessage(e));
    } else {
      // Terminal: executor already settled the ORDER side (PAID stays PAID for
      // admin retry, refunds land in REFUND_PENDING); the job row is FAILED.
      log.error("domains", "domain job failed permanently", { jobId: job.id, type: job.type, transient, error: errMessage(e) });
      await db.domainJob.update({
        where: { id: job.id },
        data: { status: "FAILED", resultJson: { error: errMessage(e) } },
      }).catch(() => undefined);
    }
  } finally {
    clearInterval(heartbeat);
  }
}

// ---------- transactional enqueue ----------

export type SiteLockTx = Prisma.TransactionClient;

/**
 * Run `fn` inside a transaction holding a per-site advisory lock. All
 * enqueue decisions (progress guard + job create + site status flip) go
 * through this, making them atomic with respect to other enqueues.
 */
export async function withSiteLock<T>(siteId: string, fn: (tx: SiteLockTx) => Promise<T>): Promise<T> {
  return db.$transaction(async (tx) => {
    // hashtext() → int4 advisory-lock key; contention scope is exactly this site.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${siteId}))`;
    return fn(tx);
  });
}

// ---------- claim / heartbeat / retry ----------

export async function claimNextJob(workerId: string): Promise<BuildJobRow | null> {
  const claimed = await db.$queryRaw<{ id: string }[]>`
    UPDATE "BuildJob" SET
      "status" = 'RUNNING',
      "lockedAt" = NOW(),
      "lockedBy" = ${workerId},
      "heartbeatAt" = NOW(),
      "attempts" = "attempts" + 1,
      "updatedAt" = NOW()
    WHERE "id" = (
      SELECT "id" FROM "BuildJob"
      WHERE "status" = 'QUEUED' AND ("runAfter" IS NULL OR "runAfter" <= NOW())
      ORDER BY "createdAt" ASC
      FOR UPDATE SKIP LOCKED
      LIMIT 1
    )
    RETURNING "id"`;
  if (claimed.length === 0) return null;
  return db.buildJob.findUnique({ where: { id: claimed[0].id } });
}

export async function heartbeatJob(jobId: string, workerId: string): Promise<void> {
  await db.buildJob
    .updateMany({
      where: { id: jobId, lockedBy: workerId, status: "RUNNING" },
      data: { heartbeatAt: new Date() },
    })
    .catch(() => undefined);
}

async function appendJobLog(job: BuildJobRow, entry: { phase: string; msg: string }): Promise<void> {
  const current = Array.isArray(job.logJson) ? (job.logJson as unknown[]) : [];
  const next = [...current, { ts: new Date().toISOString(), ...entry }].slice(-200) as Prisma.InputJsonValue;
  await db.buildJob
    .update({
      where: { id: job.id },
      data: { logJson: next },
    })
    .catch(() => undefined);
}

/** Put a transiently-failed job back into the queue with exponential backoff. */
async function releaseForRetry(job: BuildJobRow, reason: string): Promise<void> {
  const delay = backoffMs(job.attempts, queueConfig.backoffMs);
  await db.buildJob.update({
    where: { id: job.id },
    data: {
      status: "QUEUED",
      runAfter: new Date(Date.now() + delay),
      lockedAt: null,
      lockedBy: null,
      heartbeatAt: null,
    },
  });
  await appendJobLog(job, {
    phase: "queue",
    msg: `attempt ${job.attempts}/${job.maxAttempts} failed (transient: ${reason}) — retry scheduled in ${Math.round(delay / 1000)}s`,
  });
  log.warn("queue", "job released for retry", { jobId: job.id, attempt: job.attempts, delayMs: delay, reason });
}

// ---------- failure settlement ----------

/**
 * Settle the SITE side of a terminal failure the same way the runners' own
 * fail handlers do: build/rebuild → FAILED; plans keep old content (spec
 * present → previous status from the enqueue ctx; shell → FAILED).
 */
async function settleSiteFailure(job: BuildJobRow, code: string, message: string): Promise<void> {
  const result = (job.resultJson && typeof job.resultJson === "object" ? job.resultJson : {}) as Record<string, unknown>;
  const ctx = (result.ctx ?? {}) as { previousStatus?: string; hadSpec?: boolean };
  if (job.type === "PLAN" && ctx.hadSpec && ctx.previousStatus) {
    await db.site
      .update({ where: { id: job.siteId }, data: { status: ctx.previousStatus as never } })
      .catch(() => undefined);
  } else {
    await db.site.update({ where: { id: job.siteId }, data: { status: "FAILED" } }).catch(() => undefined);
  }
  await db.buildJob
    .update({
      where: { id: job.id },
      data: { status: "FAILED", resultJson: { ...result, error: code, message } },
    })
    .catch(() => undefined);
}

// ---------- orphan sweep (acceptance 1) ----------

export type SweepResult = {
  scanned: number;
  retried: number;
  failed: number;
  /** Domain-job sweep extension (Domain Management System). */
  domainScanned?: number;
  domainRetried?: number;
  domainFailed?: number;
  /** Finance-job sweep extension (Financial Core). */
  financeScanned?: number;
  financeRetried?: number;
  financeFailed?: number;
};

/**
 * Find RUNNING jobs whose worker stopped heartbeating and settle them:
 * another attempt (backoff) when attempts remain, else a transparent
 * ORPHAN_SWEPT failure with the site put back on its shelf. Runs at boot,
 * periodically, and on demand from the admin endpoint.
 */
export async function sweepOrphans(): Promise<SweepResult> {
  const now = new Date();
  const running = await db.buildJob.findMany({
    where: { status: "RUNNING" },
    select: { id: true, siteId: true, type: true, attempts: true, maxAttempts: true, heartbeatAt: true, lockedAt: true },
  });
  const result: SweepResult = { scanned: running.length, retried: 0, failed: 0 };
  for (const row of running) {
    if (!isStaleHeartbeat({ heartbeatAt: row.heartbeatAt, lockedAt: row.lockedAt, staleMs: queueConfig.staleMs, now })) continue;
    const decision = decideOrphan({ attempts: row.attempts, maxAttempts: row.maxAttempts, baseMs: queueConfig.backoffMs });
    const full = await db.buildJob.findUnique({ where: { id: row.id } });
    if (!full) continue;
    if (decision.kind === "retry") {
      await db.buildJob.update({
        where: { id: row.id },
        data: {
          status: "QUEUED",
          runAfter: new Date(Date.now() + decision.runAfterMs),
          lockedAt: null,
          lockedBy: null,
          heartbeatAt: null,
        },
      });
      await appendJobLog(full, {
        phase: "queue",
        msg: `orphaned RUNNING job swept (worker lost heartbeat) — requeued, ${decision.runAfterMs / 1000}s backoff`,
      });
      result.retried += 1;
      log.warn("queue", "orphan swept → retry", { jobId: row.id, siteId: row.siteId });
    } else {
      await appendJobLog(full, {
        phase: "queue",
        msg: "orphaned RUNNING job swept (worker lost heartbeat) — attempts exhausted, marked FAILED",
      });
      await settleSiteFailure(full, decision.code, "The build process was interrupted and attempts were exhausted. You can retry.");
      result.failed += 1;
      log.error("queue", "orphan swept → failed", { jobId: row.id, siteId: row.siteId });
    }
  }
  lastSweep = { at: now, ...result };
  state.lastSweep = lastSweep;

  // ---- DomainJob orphan sweep (same stale-heartbeat rule) ----
  const dRunning = await db.domainJob.findMany({
    where: { status: "RUNNING" },
    select: { id: true, attempts: true, maxAttempts: true, heartbeatAt: true, lockedAt: true, type: true },
  });
  result.domainScanned = dRunning.length;
  result.domainRetried = 0;
  result.domainFailed = 0;
  for (const row of dRunning) {
    if (!isStaleHeartbeat({ heartbeatAt: row.heartbeatAt, lockedAt: row.lockedAt, staleMs: queueConfig.staleMs, now })) continue;
    if (row.attempts < row.maxAttempts) {
      const delay = backoffMs(row.attempts, queueConfig.backoffMs);
      await db.domainJob.update({
        where: { id: row.id },
        data: { status: "QUEUED", runAfter: new Date(Date.now() + delay), lockedAt: null, lockedBy: null, heartbeatAt: null },
      });
      result.domainRetried += 1;
    } else {
      await db.domainJob.update({
        where: { id: row.id },
        data: { status: "FAILED", resultJson: { error: "ORPHAN_SWEPT", note: "worker lost heartbeat; order state preserved for admin retry/reconcile" } },
      });
      result.domainFailed += 1;
    }
  }

  // ---- FinanceJob orphan sweep (same stale-heartbeat rule) ----
  // A worker killed mid-job leaves the row RUNNING forever; without this
  // sweep the finance sweep's dedupe (QUEUED|RUNNING) would PERMANENTLY
  // block new PAYMENT_SYNC jobs for that transaction (audit hardening).
  const fRunning = await db.financeJob.findMany({
    where: { status: "RUNNING" },
    select: { id: true, attempts: true, maxAttempts: true, heartbeatAt: true, lockedAt: true, type: true },
  });
  result.financeScanned = fRunning.length;
  result.financeRetried = 0;
  result.financeFailed = 0;
  for (const row of fRunning) {
    if (!isStaleHeartbeat({ heartbeatAt: row.heartbeatAt, lockedAt: row.lockedAt, staleMs: queueConfig.staleMs, now })) continue;
    if (row.attempts < row.maxAttempts) {
      const delay = backoffMs(row.attempts, queueConfig.backoffMs);
      await db.financeJob.update({
        where: { id: row.id },
        data: { status: "QUEUED", runAfter: new Date(Date.now() + delay), lockedAt: null, lockedBy: null, heartbeatAt: null },
      });
      result.financeRetried += 1;
      log.warn("queue", "finance job orphan swept → retry", { jobId: row.id, type: row.type });
    } else {
      await db.financeJob.update({
        where: { id: row.id },
        data: { status: "FAILED", resultJson: { error: "ORPHAN_SWEPT", note: "worker lost heartbeat; payment/refund state preserved for admin reconcile" } },
      });
      result.financeFailed += 1;
      log.error("queue", "finance job orphan swept → failed", { jobId: row.id, type: row.type });
    }
  }

  return result;
}

// ---------- worker loop (inline + external share this engine) ----------

export type WorkerHandle = { stop(): Promise<void> };

type ModuleState = {
  workerId: string;
  handle: WorkerHandle | null;
  lastSweep: (SweepResult & { at: Date }) | null;
  lastPurge: { at: Date; deleted: number } | null;
  lastPurgeAttempt: Date | null;
};

const state = {} as ModuleState;
// Re-use state across dev-server reloads.
const g = globalThis as unknown as { __sfQueue?: ModuleState };
if (g.__sfQueue) {
  Object.assign(state, g.__sfQueue);
} else {
  state.workerId = "";
  state.handle = null;
  state.lastSweep = null;
  state.lastPurge = null;
  state.lastPurgeAttempt = null;
  g.__sfQueue = state;
}
let lastSweep = state.lastSweep as (SweepResult & { at: Date }) | null;

function errMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  return String(e ?? "UNKNOWN");
}

async function runClaimed(job: BuildJobRow, workerId: string): Promise<void> {
  const handler = executors.get(job.type);
  if (!handler) {
    // This process does not know how to run this type (e.g. an "external"
    // web process claimed before the worker registered) — give it back.
    await db.buildJob.update({
      where: { id: job.id },
      data: { status: "QUEUED", runAfter: new Date(Date.now() + 2_000), lockedAt: null, lockedBy: null, heartbeatAt: null },
    });
    log.warn("queue", "no executor registered — released", { jobId: job.id, type: job.type });
    return;
  }

  const heartbeat = setInterval(() => void heartbeatJob(job.id, workerId), queueConfig.heartbeatMs);
  try {
    log.info("queue", "job started", { jobId: job.id, type: job.type, siteId: job.siteId, attempt: job.attempts });
    await handler.execute(job);
    // Safety net: executors mark DONE themselves; never leave a RUNNING row.
    const after = await db.buildJob.findUnique({ where: { id: job.id }, select: { status: true } });
    if (after?.status === "RUNNING") {
      await db.buildJob.update({ where: { id: job.id }, data: { status: "DONE", resultJson: { note: "completed (no result payload)" } } });
    }
    log.info("queue", "job finished", { jobId: job.id, type: job.type, siteId: job.siteId });
  } catch (e) {
    const transient = isTransientJobError(e);
    if (transient && job.attempts < job.maxAttempts) {
      await releaseForRetry(job, errMessage(e));
    } else {
      log.error("queue", "job failed permanently", { jobId: job.id, type: job.type, siteId: job.siteId, transient, error: errMessage(e) });
      await handler.fail(job, e);
    }
  } finally {
    clearInterval(heartbeat);
  }
}

/**
 * Start a worker loop in THIS process. Used by the inline mode (web process,
 * Passenger-friendly) and by scripts/worker.ts (external mode). Multiple
 * loops are safe — the SKIP LOCKED claim arbitrates.
 */
export function startWorker(opts: { label?: string } = {}): WorkerHandle {
  if (state.handle) return state.handle;
  const workerId = `${opts.label ?? "worker"}-${process.pid}-${randomUUID().slice(0, 8)}`;
  state.workerId = workerId;
  let stopping = false;
  const inFlight = new Set<Promise<void>>();
  let timer: NodeJS.Timeout | null = null;

  const tick = async () => {
    while (!stopping && inFlight.size < queueConfig.concurrency) {
      let job: BuildJobRow | null = null;
      try {
        job = await claimNextJob(workerId);
      } catch (e) {
        log.error("queue", "claim failed", { error: errMessage(e) });
        break;
      }
      if (!job) {
        // No build work — pick up a domain job instead (same loop, same locks).
        let domainJob: DomainJobRow | null = null;
        try {
          domainJob = await claimNextDomainJob(workerId);
        } catch (e) {
          log.error("domains", "domain claim failed", { error: errMessage(e) });
        }
        if (domainJob) {
          const dp = runClaimedDomainJob(domainJob, workerId).finally(() => inFlight.delete(dp));
          inFlight.add(dp);
          continue;
        }
        // Then finance jobs (payment sync, fulfillment retry, sweeps).
        let financeJob: FinanceJobRow | null = null;
        try {
          financeJob = await claimNextFinanceJob(workerId);
        } catch (e) {
          log.error("finance", "finance claim failed", { error: errMessage(e) });
        }
        if (!financeJob) break;
        const fp = runClaimedFinanceJob(financeJob, workerId).finally(() => inFlight.delete(fp));
        inFlight.add(fp);
        continue;
      }
      const p = runClaimed(job, workerId).finally(() => inFlight.delete(p));
      inFlight.add(p);
    }
  };

  const loop = () => {
    if (stopping) return;
    void tick().catch(() => undefined);
    timer = setTimeout(loop, queueConfig.pollMs);
    timer.unref?.();
  };
  loop();

  state.handle = {
    stop: async () => {
      stopping = true;
      if (timer) clearTimeout(timer);
      const timeout = new Promise<void>((r) => setTimeout(r, 10_000));
      await Promise.race([Promise.allSettled([...inFlight]), timeout]);
    },
  };
  log.info("queue", "worker started", { workerId, mode: queueConfig.mode, concurrency: queueConfig.concurrency });
  return state.handle;
}

// ---------- AiCall ledger retention (observability) ----------

export async function purgeOldAiCalls(days = queueConfig.ledgerRetentionDays): Promise<number> {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const r = await db.aiCall.deleteMany({ where: { createdAt: { lt: cutoff } } });
  state.lastPurge = { at: new Date(), deleted: r.count };
  log.info("queue", "AiCall ledger retention purge", { deleted: r.count, retentionDays: days });
  return r.count;
}

// ---------- boot (called from instrumentation.ts / scripts/worker.ts) ----------

const gBoot = globalThis as unknown as { __sfQueueBooted?: boolean };

export async function bootQueue(): Promise<void> {
  if (gBoot.__sfQueueBooted) return;
  gBoot.__sfQueueBooted = true;

  try {
    const swept = await sweepOrphans();
    log.info("queue", "boot sweep done", { ...swept });
  } catch (e) {
    log.error("queue", "boot sweep failed", { error: errMessage(e) });
  }

  if (queueConfig.mode === "inline") {
    startWorker({ label: "inline" });
  } else {
    log.info("queue", "worker loop not started in this process", { mode: queueConfig.mode });
  }

  // Periodic sweeps + daily ledger retention.
  const sweeper = setInterval(() => {
    void sweepOrphans()
      .then(async (r) => {
        if (r.retried + r.failed > 0) log.warn("queue", "periodic sweep settled orphans", { ...r });
        if ((r.domainRetried ?? 0) + (r.domainFailed ?? 0) > 0) log.warn("domains", "periodic sweep settled domain orphans", { retried: r.domainRetried, failed: r.domainFailed });
        // Retention purge at most once per day per process.
        const due = !state.lastPurgeAttempt || Date.now() - state.lastPurgeAttempt.getTime() > 24 * 60 * 60 * 1000;
        if (due) {
          state.lastPurgeAttempt = new Date();
          await purgeOldAiCalls().catch(() => undefined);
        }
        // Daily domain lifecycle sweep (expiry warnings, self-heal, probes).
        await dailySweepFn?.().catch(() => undefined);
      })
      .catch(() => undefined);
  }, queueConfig.sweepIntervalMs);
  sweeper.unref?.();

  if (queueConfig.mode === "inline") {
    // Passenger restarts the app on deploy; close cleanly so in-flight jobs
    // hand over to the next boot's sweep instead of dying mid-flight.
    process.on("SIGTERM", () => {
      void state.handle?.stop();
    });
  }
}

// ---------- metrics (admin health) ----------

export type QueueMetrics = {
  mode: "inline" | "external" | "off";
  queued: number;
  queuedReady: number;
  running: number;
  staleRunning: number;
  done24h: number;
  failed24h: number;
  avgDurationMs24h: number | null;
  p95DurationMs24h: number | null;
  lastSweep: (SweepResult & { at: Date }) | null;
  lastPurge: { at: Date; deleted: number } | null;
  ledgerRetentionDays: number;
};

export async function getQueueMetrics(): Promise<QueueMetrics> {
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [queued, queuedReady, running, done, failed, doneJobs] = await Promise.all([
    db.buildJob.count({ where: { status: "QUEUED" } }),
    db.buildJob.count({ where: { status: "QUEUED", OR: [{ runAfter: null }, { runAfter: { lte: new Date() } }] } }),
    db.buildJob.count({ where: { status: "RUNNING" } }),
    db.buildJob.count({ where: { status: "DONE", updatedAt: { gte: dayAgo } } }),
    db.buildJob.count({ where: { status: "FAILED", updatedAt: { gte: dayAgo } } }),
    db.buildJob.findMany({
      where: { status: "DONE", updatedAt: { gte: dayAgo } },
      select: { resultJson: true },
      orderBy: { updatedAt: "desc" },
      take: 200,
    }),
  ]);
  const runningRows = await db.buildJob.findMany({
    where: { status: "RUNNING" },
    select: { heartbeatAt: true, lockedAt: true },
  });
  const staleRunning = runningRows.filter((r) => isStaleHeartbeat({ heartbeatAt: r.heartbeatAt, lockedAt: r.lockedAt, staleMs: queueConfig.staleMs })).length;

  const durations = doneJobs
    .map((j) => (j.resultJson && typeof j.resultJson === "object" ? (j.resultJson as Record<string, unknown>).durationMs : undefined))
    .filter((d): d is number => typeof d === "number" && d >= 0)
    .sort((a, b) => a - b);
  const avg = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : null;
  const p95 = durations.length ? durations[Math.min(durations.length - 1, Math.floor(durations.length * 0.95))] : null;

  return {
    mode: queueConfig.mode,
    queued,
    queuedReady,
    running,
    staleRunning,
    done24h: done,
    failed24h: failed,
    avgDurationMs24h: avg,
    p95DurationMs24h: p95,
    lastSweep: lastSweep ?? state.lastSweep,
    lastPurge: state.lastPurge,
    ledgerRetentionDays: queueConfig.ledgerRetentionDays,
  };
}
