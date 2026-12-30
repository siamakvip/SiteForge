import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { db } from "@/lib/db";

/**
 * GET /api/admin/domains/orders — order pipeline views.
 * Query: status (PENDING_UNKNOWN | REFUND_PENDING | FAILED | …), action, q.
 * Default: the operationally interesting ones first (pending/unknown/refund).
 */
export async function GET(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const status = req.nextUrl.searchParams.get("status")?.trim() ?? "";
  const action = req.nextUrl.searchParams.get("action")?.trim() ?? "";
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  const take = Math.min(Number(req.nextUrl.searchParams.get("take") ?? 200) || 200, 500);

  try {
    const orders = await db.domainOrder.findMany({
      where: {
        ...(status ? { status: status as never } : { status: { in: ["PENDING_PAYMENT", "PAID", "SUBMITTED", "PENDING_UNKNOWN", "REFUND_PENDING", "FAILED"] } }),
        ...(action ? { action: action as never } : {}),
        ...(q ? { name: { contains: q, mode: "insensitive" as never } } : {}),
      },
      orderBy: { updatedAt: "desc" },
      take,
      select: {
        id: true, action: true, status: true, name: true, unicodeName: true,
        periodYears: true, purchasePriceUsdCents: true, salePriceUsdCents: true,
        currency: true, provider: true, providerOrderId: true, providerRef: true,
        receiptRef: true, errorCode: true, errorMessage: true, paidAt: true,
        completedAt: true, createdAt: true, updatedAt: true, domainId: true,
        owner: { select: { id: true, email: true, name: true } },
        providerLogJson: true,
      },
    });
    return ok({ orders });
  } catch (e) {
    return errorResponse(e);
  }
}
