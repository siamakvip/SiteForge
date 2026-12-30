// Audit verification: seed a fake orphaned RUNNING FinanceJob (stale
// heartbeat) and a fake stuck PAID+IN_PROGRESS order, then wait for the
// running server's queue sweep to recover them.
import { db } from "../src/lib/db.js";

async function main() {
  const stamp = Date.now();

  // 1. Orphaned FinanceJob: RUNNING, heartbeat stopped 10 minutes ago.
  const job = await db.financeJob.create({
    data: {
      type: "PAYMENT_SYNC",
      refId: `audit-fake-tx-${stamp}`,
      status: "RUNNING",
      attempts: 0,
      maxAttempts: 5,
      lockedAt: new Date(Date.now() - 10 * 60 * 1000),
      lockedBy: "dead-worker",
      heartbeatAt: new Date(Date.now() - 10 * 60 * 1000),
    },
    select: { id: true },
  });
  console.log("SEEDED orphan FinanceJob:", job.id);

  // 2. Stuck fulfillment: PAID order, IN_PROGRESS, untouched for 20 minutes.
  const user = await db.user.findFirst({ where: { email: "demo@siteforge.dev" }, select: { id: true } });
  const order = await db.order.create({
    data: {
      orderNumber: `SO-AUDIT-${stamp}`,
      userId: user.id,
      status: "PAID",
      paymentStatus: "PAID",
      fulfillmentStatus: "IN_PROGRESS",
      currency: "USD",
      subtotalMinor: 100n,
      totalMinor: 100n,
      paidMinor: 100n,
      paidAt: new Date(Date.now() - 30 * 60 * 1000),
      updatedAt: new Date(Date.now() - 20 * 60 * 1000),
      items: { create: [{ sku: "audit.item", name: "Audit item", quantity: 1, unitAmountMinor: 100n, totalMinor: 100n, currency: "USD" }] },
    },
    select: { id: true },
  });
  console.log("SEEDED stuck order:", order.id);

  console.log("WAITING for server sweeps (75s)…");
  await new Promise((r) => setTimeout(r, 75_000));

  const jobAfter = await db.financeJob.findUnique({ where: { id: job.id }, select: { status: true, lockedAt: true, attempts: true } });
  console.log("ORPHAN JOB AFTER SWEEP:", JSON.stringify(jobAfter));
  // The sweep must clear the RUNNING state (requeue → the inline worker may
  // legitimately claim and finish it). Stuck RUNNING = sweep failed.
  const orphanRecovered = jobAfter.status !== "RUNNING";
  console.log("orphan recovered (no longer stuck RUNNING):", orphanRecovered);

  const retryJobs = await db.financeJob.findMany({
    where: { type: "ORDER_FULFILL_RETRY", refId: order.id },
    select: { id: true, status: true, attempts: true, resultJson: true },
  });
  console.log("FULFILLMENT RETRY JOBS:", JSON.stringify(retryJobs));

  const orderAfter = await db.order.findUnique({ where: { id: order.id }, select: { fulfillmentStatus: true, status: true } });
  console.log("ORDER AFTER RECOVERY:", JSON.stringify(orderAfter));

  const ok = orphanRecovered && retryJobs.length > 0 && orderAfter.fulfillmentStatus === "SUCCEEDED";
  console.log(ok ? "SWEEP RECOVERY VERIFIED" : "SWEEP RECOVERY FAILED");
  await db.financeJob.deleteMany({ where: { refId: { startsWith: "audit-fake-tx-" } } });
  await db.order.delete({ where: { id: order.id } }).catch(() => undefined);
  await db.$disconnect();
  process.exitCode = ok ? 0 : 1;
}
main().catch((e) => { console.error(e); process.exit(1); });
