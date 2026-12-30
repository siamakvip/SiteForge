import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { allow } from "@/lib/rate-limit";
import { createOrder, listOrdersForUser } from "@/modules/finance/orders";

/**
 * POST /api/billing/v2/orders — create a PENDING_PAYMENT order from catalog
 * items (prices resolved FRESH and snapshotted). Body:
 * { items:[{sku, quantity?}], currency?, idempotencyKey?, relatedType?, relatedId? }
 */
export async function POST(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  // Money-touching endpoint — modest throttle (30/hour).
  if (!allow(`fin-order:${guard.user.id}`, 30, 60 * 60_000)) {
    return bad("Too many order attempts. Please wait a bit.", 429, "RATE_LIMITED");
  }

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const items = Array.isArray(body?.items) ? (body.items as Array<Record<string, unknown>>) : null;
  if (!items || items.length === 0) {
    return bad("items (at least one {sku}) are required.", 400, "FIN_ITEMS_INVALID");
  }
  // Optional growth attribution + discount code. The client sends ONLY the
  // code string (never amounts) — the server resolves eligibility, computes
  // the discount and snapshots it (GROWTH-FINANCE-INTEGRATION.md).
  const growthEventId =
    typeof body?.growthEventId === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(body.growthEventId)
      ? body.growthEventId
      : undefined;
  const discountCode = typeof body?.discountCode === "string" && body.discountCode.trim() !== "" ? body.discountCode : undefined;

  try {
    const order = await createOrder({
      userId: guard.user.id,
      items: items.map((i) => ({
        sku: typeof i.sku === "string" ? i.sku : "",
        quantity: typeof i.quantity === "number" ? i.quantity : 1,
        priceId: typeof i.priceId === "string" ? i.priceId : undefined,
      })),
      currency: typeof body?.currency === "string" ? body.currency : undefined,
      idempotencyKey: typeof body?.idempotencyKey === "string" ? body.idempotencyKey : undefined,
      relatedType: body?.relatedType === "site" || body?.relatedType === "domain" || body?.relatedType === "subscription" ? body.relatedType : undefined,
      relatedId: typeof body?.relatedId === "string" ? body.relatedId : undefined,
      growthEventId,
      discountCode,
    });
    return ok({
      id: order.id,
      orderNumber: order.orderNumber,
      ...(order.attribution ? { attribution: order.attribution } : {}),
      ...(order.discount ? { discount: order.discount } : {}),
    });
  } catch (e) {
    return errorResponse(e);
  }
}

/** GET /api/billing/v2/orders — the caller's orders (BigInt → string wire). */
export async function GET() {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  try {
    const orders = await listOrdersForUser(guard.user.id);
    return ok({
      orders: orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        paymentStatus: o.paymentStatus,
        fulfillmentStatus: o.fulfillmentStatus,
        currency: o.currency,
        subtotalMinor: o.subtotalMinor.toString(),
        taxMinor: o.taxMinor.toString(),
        totalMinor: o.totalMinor.toString(),
        paidMinor: o.paidMinor.toString(),
        refundedMinor: o.refundedMinor.toString(),
        createdAt: o.createdAt.toISOString(),
        items: o.items.map((i) => ({
          sku: i.sku,
          name: i.name,
          quantity: i.quantity,
          unitAmountMinor: i.unitAmountMinor.toString(),
          totalMinor: i.totalMinor.toString(),
        })),
      })),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
