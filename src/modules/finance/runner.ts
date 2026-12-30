// Finance job runner — registers the FINANCE executor with the PG queue and
// wires the finance daily sweep (stale payment sync, invoice past-due,
// reservation expiry). Imported by instrumentation-node.ts, same pattern as
// domains/runner.ts.
//
// Failure contract: the executor throws and lets the QUEUE decide retry
// policy. Payment SYNC jobs never re-send a payment — they only QUERY the
// provider and let settleTransaction/failTransaction advance state.

import { db } from "@/lib/db";
import { log } from "@/lib/logger";
import { registerDailySweep, registerFinanceJobExecutor } from "@/modules/jobs/queue";
import { syncTransaction } from "./payments-core";
import { retryOrderProvisioning } from "./provisioning";
import { withWalletLock, releaseReservation, walletBalances } from "./wallet";
import { recordFinEvent } from "./events";
import { assertTransition } from "./state";

registerFinanceJobExecutor(async (job) => {
  log.info("finance", "finance job started", { jobId: job.id, type: job.type, refId: job.refId, attempt: job.attempts });
  switch (job.type) {
    case "PAYMENT_SYNC": {
      if (!job.refId) throw new Error("FIN_JOB_REF_MISSING");
      const result = await syncTransaction(job.refId);
      log.info("finance", "payment sync done", { txId: job.refId, action: result.action });
      break;
    }
    case "REFUND_SYNC": {
      // Phase 2: provider-side refund pull. Recorded honestly as unsupported
      // for now — refund state currently advances via webhooks (event-driven).
      await db.financeJob.update({
        where: { id: job.id },
        data: { status: "DONE", resultJson: { note: "refund sync is webhook-driven in phase 1" } },
      });
      break;
    }
    case "ORDER_FULFILL_RETRY": {
      if (!job.refId) throw new Error("FIN_JOB_REF_MISSING");
      await retryOrderProvisioning(job.refId);
      break;
    }
    case "RESERVATION_EXPIRE": {
      if (!job.refId) throw new Error("FIN_JOB_REF_MISSING");
      const reservation = await db.walletReservation.findUnique({ where: { id: job.refId } });
      if (!reservation || reservation.status !== "RESERVED") break;
      await withWalletLock(reservation.userId, reservation.currency, async (tx) => {
        await releaseReservation(tx, { reservationId: reservation.id, reason: "reservation expired" });
      });
      await recordFinEvent({
        type: "wallet.release",
        userId: reservation.userId,
        orderId: reservation.orderId,
        detail: { reservationId: reservation.id, reason: "expired" },
      });
      break;
    }
    case "INVOICE_PAST_DUE": {
      // Batch sweep: OPEN/PARTIALLY_PAID invoices past due → PAST_DUE.
      const now = new Date();
      const overdue = await db.invoice.findMany({
        where: { status: { in: ["OPEN", "PARTIALLY_PAID"] }, dueAt: { lt: now } },
        take: 500,
        select: { id: true, status: true },
      });
      for (const inv of overdue) {
        if (!["OPEN", "PARTIALLY_PAID"].includes(inv.status)) continue;
        assertTransition("invoice", inv.status, "PAST_DUE");
        await db.invoice.update({ where: { id: inv.id }, data: { status: "PAST_DUE" } }).catch(() => undefined);
      }
      await db.financeJob.update({
        where: { id: job.id },
        data: { status: "DONE", resultJson: { moved: overdue.length } },
      });
      break;
    }
    default:
      await db.financeJob.update({
        where: { id: job.id },
        data: { status: "FAILED", resultJson: { error: `UNKNOWN_FINANCE_JOB_TYPE:${job.type}` } },
      }).catch(() => undefined);
      log.error("finance", "unknown finance job type", { jobId: job.id, type: job.type });
      return;
  }
  log.info("finance", "finance job finished", { jobId: job.id, type: job.type });
});

/**
 * Finance sweep — every sweep tick (same interval as the domain sweep; the
 * queue calls all registered sweeps). Once-per-day heavy part (past-due +
 * reservation expiry) guarded by Setting.financeSweepAt.
 */
async function runFinanceSweepIfDue(): Promise<boolean> {
  // Cheap part every tick: enqueue PAYMENT_SYNC for stuck provider txs.
  const stuck = await db.paymentTransaction.findMany({
    where: {
      status: { in: ["PENDING", "PROCESSING"] },
      method: "PROVIDER",
      createdAt: { lt: new Date(Date.now() - 30 * 60 * 1000) },
      providerRef: { not: null },
      OR: [{ lastSyncAt: null }, { lastSyncAt: { lt: new Date(Date.now() - 15 * 60 * 1000) } }],
    },
    select: { id: true },
    take: 50,
  });
  const existingJobs = await db.financeJob.findMany({
    where: { type: "PAYMENT_SYNC", status: { in: ["QUEUED", "RUNNING"] }, refId: { in: stuck.map((s) => s.id) } },
    select: { refId: true },
  });
  const alreadyQueued = new Set(existingJobs.map((j) => j.refId));
  for (const s of stuck) {
    if (alreadyQueued.has(s.id)) continue;
    await db.financeJob.create({
      data: { type: "PAYMENT_SYNC", refId: s.id, maxAttempts: 5 },
    }).catch(() => undefined);
  }

  // Stuck fulfillment recovery: a crash between settlement commit and the
  // provisioning handlers finishing leaves the order PAID + IN_PROGRESS with
  // NO retry job (the retry job only exists for CAUGHT handler errors). The
  // sweep re-drives provisioning; handlers are idempotent (journal receipt +
  // completion-event guard), so money can never be applied twice.
  const stuckFulfillment = await db.order
    .findMany({
      where: {
        fulfillmentStatus: "IN_PROGRESS",
        status: { in: ["PAID", "PROCESSING"] },
        updatedAt: { lt: new Date(Date.now() - 15 * 60 * 1000) },
      },
      select: { id: true },
      take: 50,
    })
    .catch(() => []);
  if (stuckFulfillment.length > 0) {
    const existingRetries = await db.financeJob.findMany({
      where: { type: "ORDER_FULFILL_RETRY", status: { in: ["QUEUED", "RUNNING"] }, refId: { in: stuckFulfillment.map((o) => o.id) } },
      select: { refId: true },
    });
    const alreadyRetrying = new Set(existingRetries.map((j) => j.refId));
    for (const o of stuckFulfillment) {
      if (alreadyRetrying.has(o.id)) continue;
      log.warn("finance", "stuck IN_PROGRESS fulfillment detected — scheduling ORDER_FULFILL_RETRY", { orderId: o.id });
      await db.financeJob
        .create({ data: { type: "ORDER_FULFILL_RETRY", refId: o.id, payloadJson: { orderId: o.id } as never, maxAttempts: 5 } })
        .catch(() => undefined);
    }
  }

  // Once-per-day heavy part.
  const settings = await db.setting.findUnique({ where: { id: "system" }, select: { financeSweepAt: true } }).catch(() => null);
  const last = settings?.financeSweepAt;
  const now = Date.now();
  if (last && now - last.getTime() < 24 * 3600 * 1000) return false;

  // Expired reservations → RESERVATION_EXPIRE jobs.
  const expired = await db.walletReservation.findMany({
    where: { status: "RESERVED", expiresAt: { lt: new Date() } },
    select: { id: true },
    take: 100,
  });
  for (const r of expired) {
    await db.financeJob.create({
      data: { type: "RESERVATION_EXPIRE", refId: r.id, maxAttempts: 3 },
    }).catch(() => undefined);
  }
  // Past-due invoice sweep.
  await db.financeJob.create({ data: { type: "INVOICE_PAST_DUE", maxAttempts: 1 } }).catch(() => undefined);
  await db.setting.update({ where: { id: "system" }, data: { financeSweepAt: new Date() } }).catch(() => undefined);
  log.info("finance", "finance daily sweep done", { synced: stuck.length, expiredReservations: expired.length });
  return true;
}

registerDailySweep(runFinanceSweepIfDue);

/** Wallet overview for the customer dashboard (balances + recent ledger). */
export async function walletOverview(userId: string, currency: string) {
  return withWalletLock(userId, currency, async (tx) => walletBalances(tx, userId, currency));
}
