// Provisioning handlers (spec §4: payment ≠ completion). A settled order is
// PAID; the fulfillment state becomes real only when its handlers finish.
// Handlers are a REGISTRY — new product kinds plug in without touching the
// settlement path. Phase 1 ships:
//   wallet_credit — credits the wallet (topup orders)
//   legacy_plan   — activates the existing Plan subscription flow
//   none          — manual/admin fulfillment (order stays PROCESSING)
// Handler failures NEVER lose money: the order stays PROCESSING with
// fulfillmentStatus=FAILED and a FinanceJob retries with backoff.

import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { creditTopup } from "./wallet";
import { withWalletLock } from "./wallet";
import { recordFinEvent, FIN_EVENT_TYPES } from "./events";
import { setFulfillment } from "./orders";
import { activateSubscription } from "@/modules/billing/billing-service";

type Tx = Prisma.TransactionClient;

export type ProvisionHandler = (input: {
  tx: Tx;
  orderId: string;
  userId: string;
  item: { sku: string; quantity: number; totalMinor: bigint; currency: string; provisioningRef: string | null };
}) => Promise<Record<string, unknown>>;

const handlers: Record<string, ProvisionHandler> = {
  none: async () => ({}),

  wallet_credit: async (input) => {
    // Top-up: credit the CASH wallet. Runs under the wallet lock (atomic
    // with the settlement transaction it is called in).
    return withWalletLock(input.userId, input.item.currency, async (wtx) => {
      // Idempotency: a crash between crediting and marking fulfillment
      // SUCCEEDED must not double-credit on retry — the journal reference
      // (order id) is the receipt. One top-up item per order (phase 1).
      const existing = await wtx.journalEntry.findFirst({
        where: { kind: "TOPUP", referenceType: "payment", referenceId: input.orderId },
        select: { id: true },
      });
      if (existing) return { entryId: existing.id, alreadyCredited: true };
      const result = await creditTopup(wtx, {
        userId: input.userId,
        currency: input.item.currency,
        amountMinor: input.item.totalMinor * BigInt(input.item.quantity),
        paymentId: input.orderId,
        description: "Wallet top-up order",
      });
      await recordFinEvent({
        type: "wallet.topup",
        userId: input.userId,
        orderId: input.orderId,
        detail: { amountMinor: (input.item.totalMinor * BigInt(input.item.quantity)).toString(), entryId: result.entryId },
      });
      return { entryId: result.entryId };
    });
  },

  legacy_plan: async (input) => {
    if (!input.item.provisioningRef) throw new Error("FIN_PROVISIONING_REF_MISSING");
    const plan = await db.plan.findUnique({ where: { slug: input.item.provisioningRef }, select: { id: true, name: true } });
    if (!plan) throw new Error("FIN_PROVISIONING_TARGET_MISSING");
    const subscription = await activateSubscription(input.tx, input.userId, plan.id);
    return { subscriptionId: subscription.id, plan: plan.name };
  },
};

export function registerProvisionHandler(key: string, handler: ProvisionHandler): void {
  handlers[key] = handler;
}

/**
 * Run ALL item handlers for a settled order. Called AFTER the settlement
 * transaction commits (money state is already safe). Any handler failure
 * marks fulfillment FAILED and schedules a retry job — it never rolls back
 * the payment.
 */
export async function runOrderProvisioning(orderId: string): Promise<{ ok: boolean; detail?: unknown }> {
  const order = await db.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) return { ok: false, detail: "order missing" };
  if (order.fulfillmentStatus === "SUCCEEDED") return { ok: true, detail: "already fulfilled" };

  // Crash-window guard: a process killed between the last handler succeeding
  // and setFulfillment(SUCCEEDED) leaves the order IN_PROGRESS with the work
  // already done. The completion event is the durable receipt — never run the
  // handlers twice for one order.
  const completedEvent = await db.billingEvent.findFirst({
    where: { orderId, type: FIN_EVENT_TYPES.ORDER_COMPLETED },
    select: { id: true },
  });
  if (completedEvent) {
    await setFulfillment(orderId, "SUCCEEDED", { recoveredBy: "fulfillment-crash-guard" });
    return { ok: true, detail: "already fulfilled (recovered from completion event)" };
  }

  await setFulfillment(orderId, "IN_PROGRESS");
  try {
    const results: Record<string, unknown> = {};
    for (const item of order.items) {
      const meta = (item.metadataJson ?? {}) as { handler?: string };
      const handlerKey = meta.handler ?? "none";
      const handler = handlers[handlerKey];
      if (!handler) throw new Error(`FIN_PROVISIONING_HANDLER_UNKNOWN:${handlerKey}`);
      results[item.sku] = await handler({
        tx: db as unknown as Tx,
        orderId: order.id,
        userId: order.userId,
        item: {
          sku: item.sku,
          quantity: item.quantity,
          totalMinor: item.totalMinor,
          currency: order.currency,
          provisioningRef: item.provisioningRef,
        },
      });
    }
    await setFulfillment(orderId, "SUCCEEDED", results);
    return { ok: true, detail: results };
  } catch (e) {
    const message = e instanceof Error ? e.message : "provisioning failed";
    await setFulfillment(orderId, "FAILED", { error: message });
    await db.financeJob.create({
      data: {
        type: "ORDER_FULFILL_RETRY",
        refId: orderId,
        payloadJson: { orderId } as never,
        maxAttempts: 5,
        runAfter: new Date(Date.now() + 60_000),
      },
    }).catch(() => undefined);
    return { ok: false, detail: message };
  }
}

/** FinanceJob executor for ORDER_FULFILL_RETRY (registered by runner). */
export async function retryOrderProvisioning(orderId: string): Promise<void> {
  const result = await runOrderProvisioning(orderId);
  if (!result.ok) throw new Error(String(result.detail ?? "provisioning retry failed"));
}
