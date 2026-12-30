import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { db } from "@/lib/db";

/** GET /api/admin/finance/orders — fleet order list with filters. */
export async function GET(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  try {
    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    const status = req.nextUrl.searchParams.get("status")?.trim() ?? "";
    const take = Math.min(Number(req.nextUrl.searchParams.get("take") ?? 200) || 200, 500);
    const orders = await db.order.findMany({
      where: {
        ...(status ? { status: status as never } : {}),
        ...(q
          ? {
              OR: [
                { orderNumber: { contains: q, mode: "insensitive" as never } },
                { user: { email: { contains: q, mode: "insensitive" as never } } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take,
      include: { user: { select: { id: true, email: true, name: true } }, items: { select: { sku: true, name: true, quantity: true, totalMinor: true } } },
    });
    return ok({
      orders: orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        paymentStatus: o.paymentStatus,
        fulfillmentStatus: o.fulfillmentStatus,
        currency: o.currency,
        totalMinor: o.totalMinor.toString(),
        paidMinor: o.paidMinor.toString(),
        refundedMinor: o.refundedMinor.toString(),
        createdAt: o.createdAt.toISOString(),
        user: o.user,
        items: o.items.map((i) => ({ sku: i.sku, name: i.name, quantity: i.quantity, totalMinor: i.totalMinor.toString() })),
      })),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
