import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { db } from "@/lib/db";
import { recordDomainEvent, DOMAIN_EVENT_TYPES } from "@/modules/domains/events";

/**
 * POST /api/admin/domains/orders/[id] — controlled admin actions.
 * Body: { action: "retry" | "refund" | "cancel" }.
 *
 * retry  — re-enqueue the registrar job. Allowed only for orders that never
 *          reached the provider or died on config (PAID/FAILED with no
 *          providerOrderId). SUBMITTED/PENDING_UNKNOWN orders are NEVER
 *          re-sent from here — they go through SYNC/reconciliation instead.
 * refund — mark REFUNDED (money returned outside the platform for now: the
 *          gateway transfer happens in the gateway dashboard; this records
 *          the credit adjustment so no order stays in REFUND_PENDING).
 * cancel — cancel a still-PENDING_PAYMENT order (frees the name).
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const { id } = await params;

  const body = (await req.json().catch(() => null)) as { action?: string } | null;
  if (!body || !["retry", "refund", "cancel"].includes(body.action ?? "")) {
    return bad("action must be retry | refund | cancel.", 400, "INVALID_PAYLOAD");
  }

  const order = await db.domainOrder.findUnique({ where: { id } });
  if (!order) return errorResponse(Object.assign(new Error("DOMAIN_ORDER_NOT_FOUND"), { code: "DOMAIN_ORDER_NOT_FOUND" }));

  try {
    if (body.action === "retry") {
      // Never blind-resend: only orders the provider never accepted.
      const canRetry = ["PAID", "FAILED"].includes(order.status) && !order.providerOrderId;
      if (!canRetry) {
        return bad("This order has reached the provider — use reconciliation (SYNC) instead.", 409, "DOMAIN_RETRY_FORBIDDEN");
      }
      await db.domainJob.create({
        data: {
          type: order.action === "RENEW" ? "RENEW" : "REGISTER",
          orderId: order.id,
          domainId: order.domainId,
          payloadJson: { orderId: order.id },
          maxAttempts: 3,
        },
      });
      await db.domainOrder.update({ where: { id: order.id }, data: { status: "PAID", errorCode: null, errorMessage: null } });
      await recordDomainEvent({ domainId: order.domainId, orderId: order.id, actorId: guard.user.id, actorRole: "ADMIN", type: DOMAIN_EVENT_TYPES.ADMIN_RETRY, detail: {} });
      return ok({ retried: true });
    }

    if (body.action === "refund") {
      if (order.status !== "REFUND_PENDING") {
        return bad("Only REFUND_PENDING orders can be marked refunded.", 409, "DOMAIN_REFUND_STATE");
      }
      await db.domainOrder.update({ where: { id: order.id }, data: { status: "REFUNDED" } });
      await recordDomainEvent({
        domainId: order.domainId,
        orderId: order.id,
        actorId: guard.user.id,
        actorRole: "ADMIN",
        type: DOMAIN_EVENT_TYPES.REFUND_MARKED,
        detail: { saleUsdCents: order.salePriceUsdCents, note: "credit adjustment recorded by admin" },
      });
      return ok({ refunded: true });
    }

    // cancel
    if (order.status !== "PENDING_PAYMENT") {
      return bad("Only PENDING_PAYMENT orders can be cancelled.", 409, "DOMAIN_CANCEL_STATE");
    }
    await db.domainOrder.update({ where: { id: order.id }, data: { status: "CANCELLED", errorMessage: "cancelled by admin" } });
    await recordDomainEvent({ orderId: order.id, actorId: guard.user.id, actorRole: "ADMIN", type: "ORDER_CANCELLED", detail: { by: "admin" } });
    return ok({ cancelled: true });
  } catch (e) {
    return errorResponse(e);
  }
}
