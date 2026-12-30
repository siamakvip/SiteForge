import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getInvoiceForViewer } from "@/modules/finance/invoices";
import { formatMoney } from "@/modules/finance/currency";
import { Badge } from "@/components/ui/badge";

/** Invoice detail — server-rendered snapshot view + print link. The printed
 * document uses the printable HTML endpoint (browser print → PDF). */
export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const { t } = await getT();
  const invoice = await getInvoiceForViewer(id, { id: user.id, role: user.role });
  if (!invoice) notFound();

  const seller = (invoice.sellerJson ?? {}) as Record<string, unknown>;
  const buyer = (invoice.buyerJson ?? {}) as Record<string, unknown>;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-slate-400">{invoice.invoiceNumber}</p>
          <h1 className="text-2xl font-bold text-white">{t("fin.invoices.title")}</h1>
        </div>
        <div className="flex items-center gap-3">
          <Badge tone={invoice.status === "PAID" ? "success" : invoice.status === "PAST_DUE" ? "danger" : "info"}>{invoice.status}</Badge>
          <a
            href={`/api/billing/v2/invoices/${invoice.id}?format=html`}
            target="_blank"
            rel="noreferrer"
            className="text-sm text-accent underline"
          >
            {t("fin.invoices.viewPrint")}
          </a>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-line p-4 text-sm">
          <h3 className="text-xs uppercase text-slate-400">{t("fin.invoices.seller")}</h3>
          <p className="mt-1 font-bold">{String(seller.name ?? "SiteForge")}</p>
          {seller.address ? <p className="text-slate-400">{String(seller.address)}</p> : null}
          {seller.taxId ? <p className="text-slate-400">Tax ID: {String(seller.taxId)}</p> : null}
        </div>
        <div className="rounded-2xl border border-line p-4 text-sm">
          <h3 className="text-xs uppercase text-slate-400">{t("fin.invoices.buyer")}</h3>
          <p className="mt-1 font-bold">{String(buyer.fullName ?? buyer.billingEmail ?? "—")}</p>
          {buyer.billingEmail ? <p className="text-slate-400">{String(buyer.billingEmail)}</p> : null}
          {buyer.country ? <p className="text-slate-400">{String(buyer.country)}</p> : null}
        </div>
      </div>

      <div className="rounded-2xl border border-line p-5">
        <table className="w-full text-sm">
          <thead className="text-slate-400">
            <tr>
              <th className="p-2 text-left">{t("fin.invoices.description")}</th>
              <th className="p-2 text-right">{t("fin.invoices.qty")}</th>
              <th className="p-2 text-right">{t("fin.invoices.unit")}</th>
              <th className="p-2 text-right">{t("fin.invoices.tax")}</th>
              <th className="p-2 text-right">{t("fin.invoices.amount")}</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((l) => (
              <tr key={l.id} className="border-t border-line/60">
                <td className="p-2">
                  {l.description} {l.sku ? <span className="text-xs text-slate-500">({l.sku})</span> : null}
                </td>
                <td className="p-2 text-right">{l.quantity}</td>
                <td className="p-2 text-right font-mono">{formatMoney(l.unitAmountMinor, invoice.currency)}</td>
                <td className="p-2 text-right font-mono">{formatMoney(l.taxMinor, invoice.currency)}</td>
                <td className="p-2 text-right font-mono">{formatMoney(l.totalMinor, invoice.currency)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={4} className="p-2 text-right text-slate-400">{t("fin.invoices.total")}</td>
              <td className="p-2 text-right font-mono font-bold">{formatMoney(invoice.totalMinor, invoice.currency)}</td>
            </tr>
            <tr>
              <td colSpan={4} className="p-2 text-right text-slate-400">{t("fin.invoices.paid")}</td>
              <td className="p-2 text-right font-mono">{formatMoney(invoice.paidMinor, invoice.currency)}</td>
            </tr>
            <tr>
              <td colSpan={4} className="p-2 text-right text-slate-400">{t("fin.invoices.remaining")}</td>
              <td className="p-2 text-right font-mono">{formatMoney(invoice.remainingMinor, invoice.currency)}</td>
            </tr>
          </tfoot>
        </table>
        {invoice.dueAt ? <p className="mt-3 text-xs text-slate-400">{t("fin.invoices.due")} {invoice.dueAt.toISOString().slice(0, 10)}</p> : null}
      </div>
    </div>
  );
}
