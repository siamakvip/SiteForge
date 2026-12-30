import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { listInvoicesForUser } from "@/modules/finance/invoices";

/** GET /api/billing/v2/invoices — the caller's invoices. */
export async function GET() {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  try {
    const invoices = await listInvoicesForUser(guard.user.id);
    const rows = invoices.map((i) => ({
      id: i.id,
      invoiceNumber: i.invoiceNumber,
      status: i.status,
      currency: i.currency,
      totalMinor: i.totalMinor.toString(),
      paidMinor: i.paidMinor.toString(),
      remainingMinor: i.remainingMinor.toString(),
      issuedAt: i.issuedAt?.toISOString() ?? null,
      dueAt: i.dueAt?.toISOString() ?? null,
      orderNumber: i.order?.orderNumber ?? null,
    }));
    return ok({ invoices: rows });
  } catch (e) {
    return errorResponse(e);
  }
}
