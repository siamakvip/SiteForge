// BillingEvent writer — the finance audit trail (spec §14: actor recorded for
// every change; every sensitive operation lands here).

import { db } from "@/lib/db";

export const FIN_EVENT_TYPES = {
  ORDER_CREATED: "order.created",
  ORDER_CHECKOUT_STARTED: "order.checkout_started",
  ORDER_PAID: "order.paid",
  ORDER_COMPLETED: "order.completed",
  ORDER_CANCELLED: "order.cancelled",
  ORDER_FULFILLMENT_FAILED: "order.fulfillment_failed",
  INVOICE_FINALIZED: "invoice.finalized",
  INVOICE_PAYMENT_APPLIED: "invoice.payment_applied",
  PAYMENT_INITIATED: "payment.initiated",
  PAYMENT_SETTLED: "payment.settled",
  PAYMENT_FAILED: "payment.failed",
  PAYMENT_SYNCED: "payment.synced",
  REFUND_CREATED: "refund.created",
  REFUND_SETTLED: "refund.settled",
  WALLET_TOPUP: "wallet.topup",
  WALLET_PAYMENT: "wallet.payment",
  WALLET_RESERVE: "wallet.reserve",
  WALLET_CAPTURE: "wallet.capture",
  WALLET_RELEASE: "wallet.release",
  WALLET_GIFT: "wallet.gift",
  WALLET_ADMIN_ADJUST: "wallet.admin_adjust",
  WEBHOOK_RECEIVED: "webhook.received",
  WEBHOOK_DEAD: "webhook.dead",
  RECON_DIFFERENCE: "recon.difference",
  RECON_RESOLVED: "recon.resolved",
  PROFILE_UPDATED: "billing_profile.updated",
  PROVIDER_UPDATED: "provider.updated",
  PROVIDER_HEALTH: "provider.health",
} as const;

export type FinEventActor = {
  actorId?: string;
  actorRole?: string;
};

export async function recordFinEvent(
  input: {
    type: string;
    userId?: string;
    orderId?: string;
    invoiceId?: string;
    txId?: string;
    detail?: unknown;
  } & FinEventActor
): Promise<void> {
  await db.billingEvent.create({
    data: {
      type: input.type,
      userId: input.userId ?? null,
      orderId: input.orderId ?? null,
      invoiceId: input.invoiceId ?? null,
      txId: input.txId ?? null,
      actorId: input.actorId ?? null,
      actorRole: input.actorRole ?? null,
      detailJson: (input.detail ?? null) as never,
    },
    select: { id: true },
  });
}
