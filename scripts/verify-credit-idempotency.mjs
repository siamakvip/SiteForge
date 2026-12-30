// Audit verification: wallet_credit provisioning idempotency.
// Seed a PAID topup order (IN_PROGRESS) whose TOPUP journal entry ALREADY
// exists (simulating a crash after crediting, before fulfillment marking),
// then re-run provisioning: the wallet must NOT be credited twice.
import { db } from "../src/lib/db.js";
import { runOrderProvisioning } from "../src/modules/finance/provisioning.js";
import { withWalletLock, walletBalances } from "../src/modules/finance/wallet.js";

async function main() {
  const stamp = Date.now();
  const user = await db.user.findFirst({ where: { email: "demo@siteforge.dev" }, select: { id: true } });

  // Baseline wallet balance.
  const before = await withWalletLock(user.id, "USD", (tx) => walletBalances(tx, user.id, "USD"));

  const order = await db.order.create({
    data: {
      orderNumber: `SO-AUDIT-${stamp}`,
      userId: user.id,
      status: "PAID",
      paymentStatus: "PAID",
      fulfillmentStatus: "IN_PROGRESS",
      currency: "USD",
      subtotalMinor: 1000n,
      totalMinor: 1000n,
      paidMinor: 1000n,
      paidAt: new Date(Date.now() - 30 * 60 * 1000),
      updatedAt: new Date(Date.now() - 20 * 60 * 1000),
      items: {
        create: [{
          sku: "wallet.topup", name: "Wallet top-up", quantity: 1,
          unitAmountMinor: 1000n, totalMinor: 1000n, currency: "USD",
          metadataJson: { handler: "wallet_credit" },
        }],
      },
    },
    select: { id: true },
  });

  // Simulate the crash window: the credit already happened.
  const { creditTopup } = await import("../src/modules/finance/wallet.js");
  await withWalletLock(user.id, "USD", (tx) =>
    creditTopup(tx, { userId: user.id, currency: "USD", amountMinor: 1000n, paymentId: order.id, description: "Wallet top-up order" })
  );
  const mid = await withWalletLock(user.id, "USD", (tx) => walletBalances(tx, user.id, "USD"));

  // Retry provisioning (what the sweep / retry job does).
  const result = await runOrderProvisioning(order.id);

  const after = await withWalletLock(user.id, "USD", (tx) => walletBalances(tx, user.id, "USD"));
  const topups = await db.journalEntry.findMany({ where: { kind: "TOPUP", referenceType: "payment", referenceId: order.id }, select: { id: true } });

  const ok = mid.CASH === before.CASH + 1000n && after.CASH === mid.CASH && topups.length === 1 && result.ok === true;
  console.log("balance before:", before.CASH.toString(), "| after credit:", mid.CASH.toString(), "| after retry:", after.CASH.toString());
  console.log("TOPUP entries for order:", topups.length, "| provisioning:", JSON.stringify(result));
  console.log(ok ? "CREDIT IDEMPOTENCY VERIFIED (no double credit)" : "IDEMPOTENCY FAILED — DOUBLE CREDIT");
  await db.order.delete({ where: { id: order.id } }).catch(() => undefined);
  await db.$disconnect();
  process.exitCode = ok ? 0 : 1;
}
main().catch((e) => { console.error(e); process.exit(1); });
