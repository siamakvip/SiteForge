import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { getOrderForViewer } from "@/modules/finance/orders";

/** GET /api/billing/v2/orders/[id] — order detail (ownership enforced). */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await ctx.params;
  try {
    const order = await getOrderForViewer(id, { id: guard.user.id, role: guard.user.role });
    if (!order) return bad("order not found", 404, "FIN_ORDER_NOT_FOUND");
    return ok({
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        fulfillmentStatus: order.fulfillmentStatus,
        currency: order.currency,
        subtotalMinor: order.subtotalMinor.toString(),
        taxMinor: order.taxMinor.toString(),
        totalMinor: order.totalMinor.toString(),
        paidMinor: order.paidMinor.toString(),
        refundedMinor: order.refundedMinor.toString(),
        createdAt: order.createdAt.toISOString(),
        items: order.items.map((i) => ({
          sku: i.sku,
          name: i.name,
          quantity: i.quantity,
          unitAmountMinor: i.unitAmountMinor.toString(),
          taxMinor: i.taxMinor.toString(),
          totalMinor: i.totalMinor.toString(),
        })),
        transactions: order.transactions.map((t) => ({
          id: t.id,
          method: t.method,
          provider: t.provider,
          status: t.status,
          amountMinor: t.amountMinor.toString(),
          paidMinor: t.paidMinor.toString(),
          refundedMinor: t.refundedMinor.toString(),
          failureCode: t.failureCode,
          createdAt: t.createdAt.toISOString(),
        })),
        invoices: order.invoices.map((i) => ({ id: i.id, invoiceNumber: i.invoiceNumber, status: i.status })),
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
