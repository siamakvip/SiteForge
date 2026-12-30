import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { listPlans, getCurrentSubscription } from "@/modules/billing/billing-service";
import { db } from "@/lib/db";
import { formatMoney } from "@/modules/finance/currency";
import { withWalletLock, walletBalances } from "@/modules/finance/wallet";
import { PricingCards } from "@/components/pricing-cards";
import { Badge } from "@/components/ui/badge";
import { subKey } from "@/i18n/client";
import { formatDate, formatUsd } from "@/lib/utils";
import { Info } from "lucide-react";
import { GrowthSlot } from "@/components/growth/growth-slot";

export default async function BillingPage() {
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const [sub, plans] = await Promise.all([
    getCurrentSubscription(user.id),
    listPlans(),
  ]);

  // Finance Core v2: wallet + recent orders/invoices (independent of the
  // legacy plan flow above).
  const walletAccounts = await db.ledgerAccount.findMany({
    where: { code: { startsWith: `WALLET:${user.id}:` } },
    select: { code: true },
  });
  const walletCurrencies = [
    ...new Set(
      walletAccounts
        .map((a) => a.code.split(":")[2])
        .filter((c): c is string => typeof c === "string" && c.length > 0)
    ),
  ];
  const wallets = [];
  for (const c of walletCurrencies) {
    const b = await withWalletLock(user.id, c, (tx) => walletBalances(tx, user.id, c));
    wallets.push({ currency: c, spendable: b.CASH + b.PROMO + b.REFUND + b.MANUAL, held: b.HELD });
  }
  const orders = await db.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 5,
  });
  const invoices = await db.invoice.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{t("bill.title")}</h1>
        <p className="mt-1.5 text-sm text-slate-400">{t("bill.sub")}</p>
      </div>

      {/* Current plan */}
      <div className="noise hero-mesh rounded-2xl border border-line p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold text-white">{t("bill.current")}</h2>
              {sub ? (
                <Badge tone={sub.status}>{t(subKey(sub.status))}</Badge>
              ) : null}
            </div>
            {sub ? (
              <>
                <p className="mt-2 text-3xl font-extrabold text-white">
                  {sub.plan.name}
                  <span className="ms-2 align-middle text-sm font-medium text-slate-400">
                    {formatUsd(sub.plan.priceUsd)}{t("pricing.perMonth")}
                  </span>
                </p>
                <p className="mt-1.5 text-sm text-slate-400">
                  {t("bill.renews")} {formatDate(sub.currentPeriodEnd, locale)}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-400">{t("bill.noSub")}</p>
            )}
          </div>
        </div>
      </div>

      {/* Finance Core v2 — wallet + orders + invoices */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-line p-5">
          <h2 className="mb-2 font-bold text-white">{t("fin.bill.walletCard")}</h2>
          {wallets.length === 0 ? (
            <p className="text-sm text-slate-400">No wallet yet.</p>
          ) : (
            wallets.map((w) => (
              <p key={w.currency} className="font-mono text-sm text-slate-300">
                {formatMoney(w.spendable, w.currency)}
                {w.held > 0n ? <span className="text-slate-500"> ({formatMoney(w.held, w.currency)} {t("fin.bill.held")})</span> : null}
              </p>
            ))
          )}
          <Link href="/dashboard/billing/wallet" className="mt-3 inline-block text-sm text-accent underline">
            {t("fin.bill.openWallet")}
          </Link>
        </div>
        <div className="rounded-2xl border border-line p-5 md:col-span-2">
          <h2 className="mb-2 font-bold text-white">{t("fin.orders.recent")}</h2>
          <ul className="space-y-1.5 text-sm">
            {orders.map((o) => (
              <li key={o.id} className="flex items-center justify-between">
                <Link href={`/dashboard/billing/orders/${o.id}`} className="font-mono text-xs text-accent underline">
                  {o.orderNumber}
                </Link>
                <span className="text-slate-400">
                  {formatMoney(o.totalMinor, o.currency)} · {o.paymentStatus.toLowerCase()}
                </span>
              </li>
            ))}
            {orders.length === 0 ? <li className="text-slate-400">{t("fin.orders.empty")}</li> : null}
          </ul>
          <h2 className="mb-2 mt-4 font-bold text-white">{t("fin.invoices.recent")}</h2>
          <ul className="space-y-1.5 text-sm">
            {invoices.map((i) => (
              <li key={i.id} className="flex items-center justify-between">
                <Link href={`/dashboard/billing/invoices/${i.id}`} className="font-mono text-xs text-accent underline">
                  {i.invoiceNumber}
                </Link>
                <span className="text-slate-400">
                  {formatMoney(i.totalMinor, i.currency)} · {i.status.toLowerCase()}
                </span>
              </li>
            ))}
            {invoices.length === 0 ? <li className="text-slate-400">{t("fin.invoices.empty")}</li> : null}
          </ul>
          <Link href="/dashboard/billing/profile" className="mt-3 inline-block text-sm text-accent underline">
            {t("fin.bill.profileLink")}
          </Link>
        </div>
      </div>

      {/* Plans */}
      <div>
        <h2 className="mb-4 text-sm font-semibold text-white">{t("bill.changePlan")}</h2>
        <PricingCards plans={plans} ctaBase="/dashboard/billing/checkout" currentSlug={sub?.plan.slug ?? null} />
      </div>

      {/* Growth engine — side services / credits / renewals on the billing hub */}
      <GrowthSlot placement="profile_billing" variant="card" limit={2} locale={locale} />

      {/* Mock note */}
      <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface/60 p-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
        <p className="text-sm text-slate-400">{t("bill.mockNote")}</p>
      </div>
    </div>
  );
}
