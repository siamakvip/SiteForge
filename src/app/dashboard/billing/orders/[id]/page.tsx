import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { db } from "@/lib/db";
import { assertOrderAccess } from "@/modules/finance/orders";
import { formatMoney } from "@/modules/finance/currency";
import { withWalletLock, walletBalances } from "@/modules/finance/wallet";
import { OrderActions } from "@/components/finance/order-actions";
import { Badge } from "@/components/ui/badge";

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const { t, locale } = await getT();
  const order = await db.order.findUnique({
    where: { id },
    include: {
      items: true,
      transactions: { orderBy: { createdAt: "desc" } },
      invoices: true,
      reservations: true,
    },
  });
  assertOrderAccess(order, { id: user.id, role: user.role });
  if (!order) notFound();

  const outstanding = order.totalMinor - order.paidMinor;
  const walletCurrency = order.currency;
  const wb = await withWalletLock(user.id, walletCurrency, (tx) => walletBalances(tx, user.id, walletCurrency));
  const spendable = wb.CASH + wb.PROMO + wb.REFUND + wb.MANUAL;

  const allowMock =
    process.env.NODE_ENV !== "production" &&
    process.env.FINANCE_TEST_ADAPTER === "1";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="font-mono text-xs text-slate-400">{order.orderNumber}</p>
        <h1 className="text-2xl font-bold text-white">{t("fin.order.title")}</h1>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge tone={order.status === "COMPLETED" || order.status === "PAID" ? "success" : order.status === "CANCELLED" || order.status === "FAILED" ? "danger" : "info"}>{order.status}</Badge>
          <Badge tone="info">{order.paymentStatus}</Badge>
          <Badge tone={order.fulfillmentStatus === "FAILED" ? "danger" : "neutral"}>{t("fin.order.fulfillment")}: {order.fulfillmentStatus}</Badge>
        </div>
      </div>

      <div className="rounded-2xl border border-line p-5">
        <table className="w-full text-sm">
          <tbody>
            {order.items.map((i) => (
              <tr key={i.id} className="border-b border-line/60">
                <td className="py-2">
                  {i.name} <span className="text-xs text-slate-500">({i.sku})</span>
                </td>
                <td className="py-2 text-right">×{i.quantity}</td>
                <td className="py-2 text-right font-mono">{formatMoney(i.totalMinor, order.currency)}</td>
              </tr>
            ))}
            <tr>
              <td colSpan={2} className="py-2 text-right text-slate-400">{t("fin.invoices.tax")}</td>
              <td className="py-2 text-right font-mono">{formatMoney(order.taxMinor, order.currency)}</td>
            </tr>
            <tr>
              <td colSpan={2} className="py-2 text-right font-bold">{t("fin.invoices.total")}</td>
              <td className="py-2 text-right font-mono font-bold">{formatMoney(order.totalMinor, order.currency)}</td>
            </tr>
            <tr>
              <td colSpan={2} className="py-2 text-right text-slate-400">{t("fin.invoices.paid")}</td>
              <td className="py-2 text-right font-mono">{formatMoney(order.paidMinor, order.currency)}</td>
            </tr>
            {outstanding > 0n ? (
              <tr>
                <td colSpan={2} className="py-2 text-right text-slate-400">{t("fin.order.outstanding")}</td>
                <td className="py-2 text-right font-mono text-amber-400">{formatMoney(outstanding, order.currency)}</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {order.status === "PENDING_PAYMENT" && outstanding > 0n ? (
        <OrderActions
          orderId={order.id}
          canPayWallet={!order.items.some((i) => ((i.metadataJson ?? {}) as { handler?: string }).handler === "wallet_credit") && spendable > 0n}
          walletSpendableMinor={spendable.toString()}
          outstandingMinor={outstanding.toString()}
          currency={order.currency}
          allowMock={allowMock}
          locale={locale}
        />
      ) : null}

      {order.transactions.length > 0 ? (
        <div className="rounded-2xl border border-line p-5">
          <h2 className="mb-3 font-bold text-white">{t("fin.order.attempts")}</h2>
          <ul className="space-y-2 text-sm">
            {order.transactions.map((tx) => (
              <li key={tx.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-2">
                <span>
                  <Badge tone={tx.status === "SUCCEEDED" ? "success" : tx.status === "PENDING" || tx.status === "PROCESSING" ? "info" : "danger"}>{tx.status}</Badge>
                  <span className="ms-2">{tx.provider}</span>
                  <span className="ms-2 text-xs text-slate-500">{tx.method.toLowerCase()}</span>
                </span>
                <span className="font-mono">{formatMoney(tx.amountMinor, tx.currency)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {order.invoices.length > 0 ? (
        <div className="rounded-2xl border border-line p-5">
          <h2 className="mb-2 font-bold text-white">{t("fin.invoices.title")}</h2>
          {order.invoices.map((inv) => (
            <a key={inv.id} href={`/api/billing/v2/invoices/${inv.id}?format=html`} target="_blank" rel="noreferrer" className="text-sm text-accent underline">
              {inv.invoiceNumber} — {t("fin.invoices.viewPrint")} ({inv.status})
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}
