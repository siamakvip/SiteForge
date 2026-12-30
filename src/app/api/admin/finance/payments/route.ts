import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { db } from "@/lib/db";

/** GET /api/admin/finance/payments — payment transactions + webhook inbox. */
export async function GET(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  try {
    const status = req.nextUrl.searchParams.get("status")?.trim() ?? "";
    const provider = req.nextUrl.searchParams.get("provider")?.trim() ?? "";
    const take = Math.min(Number(req.nextUrl.searchParams.get("take") ?? 200) || 200, 500);
    const txns = await db.paymentTransaction.findMany({
      where: {
        ...(status ? { status: status as never } : {}),
        ...(provider ? { provider } : {}),
      },
      orderBy: { createdAt: "desc" },
      take,
      include: { order: { select: { orderNumber: true } } },
    });
    const users = await db.user.findMany({ where: { id: { in: [...new Set(txns.map((t) => t.userId))] } }, select: { id: true, email: true } });
    const usersById = new Map(users.map((u) => [u.id, u]));
    const events = await db.paymentEvent.findMany({
      orderBy: { receivedAt: "desc" },
      take: 100,
    });
    return ok({
      transactions: txns.map((t) => ({
        id: t.id,
        provider: t.provider,
        method: t.method,
        status: t.status,
        currency: t.currency,
        amountMinor: t.amountMinor.toString(),
        paidMinor: t.paidMinor.toString(),
        refundedMinor: t.refundedMinor.toString(),
        providerRef: t.providerRef,
        providerPaymentRef: t.providerPaymentRef,
        failureCode: t.failureCode,
        createdAt: t.createdAt.toISOString(),
        lastSyncAt: t.lastSyncAt?.toISOString() ?? null,
        orderNumber: t.order.orderNumber,
        user: usersById.get(t.userId) ?? null,
      })),
      events: events.map((ev) => ({
        id: ev.id,
        provider: ev.provider,
        eventId: ev.eventId,
        type: ev.type,
        status: ev.status,
        attempts: ev.attempts,
        error: ev.error,
        receivedAt: ev.receivedAt.toISOString(),
      })),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
