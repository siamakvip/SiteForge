import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { customerFinancialProfile } from "@/modules/finance/admin";

/** GET /api/admin/finance/customers/[id] — full financial profile. */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const { id } = await ctx.params;
  try {
    const p = await customerFinancialProfile(id);
    return ok({
      user: p.user,
      profile: p.profile,
      wallets: p.wallets,
      orders: p.orders.map((o) => ({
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
      })),
      invoices: p.invoices.map((i) => ({
        id: i.id,
        invoiceNumber: i.invoiceNumber,
        status: i.status,
        currency: i.currency,
        totalMinor: i.totalMinor.toString(),
        paidMinor: i.paidMinor.toString(),
        remainingMinor: i.remainingMinor.toString(),
        issuedAt: i.issuedAt?.toISOString() ?? null,
      })),
      transactions: p.transactions.map((t) => ({
        id: t.id,
        provider: t.provider,
        method: t.method,
        status: t.status,
        currency: t.currency,
        amountMinor: t.amountMinor.toString(),
        paidMinor: t.paidMinor.toString(),
        refundedMinor: t.refundedMinor.toString(),
        createdAt: t.createdAt.toISOString(),
      })),
      refunds: p.refunds.map((r) => ({
        id: r.id,
        txId: r.txId,
        amountMinor: r.amountMinor.toString(),
        currency: r.currency,
        destination: r.destination,
        status: r.status,
        reason: r.reason,
        createdAt: r.createdAt.toISOString(),
      })),
      events: p.events.slice(0, 50).map((ev) => ({
        id: ev.id,
        type: ev.type,
        actorId: ev.actorId,
        createdAt: ev.createdAt.toISOString(),
        detail: ev.detailJson,
      })),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
