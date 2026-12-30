import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { getInvoiceForViewer, renderInvoiceHtml } from "@/modules/finance/invoices";

/**
 * GET /api/billing/v2/invoices/[id] — invoice JSON (?format=html → printable
 * document; the browser print dialog produces the PDF — honest v1).
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await ctx.params;
  try {
    const invoice = await getInvoiceForViewer(id, { id: guard.user.id, role: guard.user.role });
    if (req.nextUrl.searchParams.get("format") === "html") {
      const html = renderInvoiceHtml(invoice);
      return new Response(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Disposition": `inline; filename="${invoice.invoiceNumber}.html"`,
        },
      });
    }
    return ok({
      invoice: {
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        status: invoice.status,
        currency: invoice.currency,
        issuedAt: invoice.issuedAt?.toISOString() ?? null,
        dueAt: invoice.dueAt?.toISOString() ?? null,
        seller: invoice.sellerJson,
        buyer: invoice.buyerJson,
        subtotalMinor: invoice.subtotalMinor.toString(),
        taxMinor: invoice.taxMinor.toString(),
        totalMinor: invoice.totalMinor.toString(),
        paidMinor: invoice.paidMinor.toString(),
        remainingMinor: invoice.remainingMinor.toString(),
        lines: invoice.lines.map((l) => ({
          description: l.description,
          sku: l.sku,
          quantity: l.quantity,
          unitAmountMinor: l.unitAmountMinor.toString(),
          taxMinor: l.taxMinor.toString(),
          totalMinor: l.totalMinor.toString(),
        })),
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
