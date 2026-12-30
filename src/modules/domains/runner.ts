// Domain job runner — registers the DOMAIN executor with the PG queue and
// wires the daily lifecycle sweep. Imported by instrumentation-node.ts so the
// executor exists BEFORE any job can be claimed (same pattern as the build
// runners).
//
// Failure contract with queue.ts: the executor throws and lets the QUEUE
// decide (policy.ts reads DomainAdapterError.retryable). The executor itself
// settles the ORDER side for terminal provider answers (REFUND_PENDING /
// PENDING_UNKNOWN / error stamps) BEFORE throwing — so a FAILED job row never
// leaves money or order state ambiguous.

import { db } from "@/lib/db";
import { log } from "@/lib/logger";
import { registerDailySweep, registerDomainJobExecutor } from "@/modules/jobs/queue";
import { DomainServiceError, runRegisterJob, runRenewJob, runNameserversJob, runSyncJob } from "./order-service";
import { sweepDomains } from "./lifecycle";

registerDomainJobExecutor(async (job) => {
  const like = {
    id: job.id,
    type: job.type,
    orderId: job.orderId,
    domainId: job.domainId,
    payloadJson: job.payloadJson,
    attempts: job.attempts,
    maxAttempts: job.maxAttempts,
  };
  log.info("domains", "domain job started", { jobId: job.id, type: job.type, orderId: job.orderId, attempt: job.attempts });
  switch (job.type) {
    case "REGISTER":
      await runRegisterJob(like);
      break;
    case "RENEW":
      await runRenewJob(like);
      break;
    case "SYNC":
      await runSyncJob(like);
      break;
    case "NAMESERVERS":
      await runNameserversJob(like);
      break;
    default:
      // Unknown type — settle transparently instead of retrying forever.
      await db.domainJob.update({
        where: { id: job.id },
        data: { status: "FAILED", resultJson: { error: "UNKNOWN_JOB_TYPE", message: String(job.type) } },
      }).catch(() => undefined);
      log.error("domains", "unknown domain job type", { jobId: job.id, type: job.type });
      return;
  }
  log.info("domains", "domain job finished", { jobId: job.id, type: job.type });
});

/** Once-per-day lifecycle sweep, called from the queue's periodic sweeper. */
async function runDailyDomainSweepIfDue(): Promise<boolean> {
  const settings = await db.setting.findUnique({ where: { id: "system" }, select: { domainSweepAt: true } }).catch(() => null);
  const last = settings?.domainSweepAt;
  const now = Date.now();
  if (last && now - last.getTime() < 24 * 3600 * 1000) return false;
  try {
    const result = await sweepDomains();
    log.info("domains", "daily sweep done", { ...result });
    return true;
  } catch (e) {
    log.error("domains", "daily sweep failed", { error: e instanceof Error ? e.message : String(e) });
    return false;
  }
}

registerDailySweep(runDailyDomainSweepIfDue);

// Keep DomainServiceError import referenced for typed consumers (tests).
export { DomainServiceError };
