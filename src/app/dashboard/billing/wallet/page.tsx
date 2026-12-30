import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { db } from "@/lib/db";
import { withWalletLock, walletBalances } from "@/modules/finance/wallet";
import { listCatalog } from "@/modules/finance/catalog";
import { formatMoney } from "@/modules/finance/currency";
import { WalletTopup } from "@/components/finance/wallet-topup";
import { Badge } from "@/components/ui/badge";

export default async function WalletPage() {
  const user = await requirePageUser();
  const { t, locale } = await getT();

  // Currencies the wallet holds accounts for.
  const accounts = await db.ledgerAccount.findMany({
    where: { code: { startsWith: `WALLET:${user.id}:` } },
    select: { code: true },
  });
  const currencies = [
    ...new Set(
      accounts
        .map((a) => a.code.split(":")[2])
        .filter((c): c is string => typeof c === "string" && c.length > 0)
    ),
  ];

  const balances = [];
  for (const currency of currencies) {
    const b = await withWalletLock(user.id, currency, (tx) => walletBalances(tx, user.id, currency));
    balances.push({ currency, ...b });
  }

  const ledger = await db.journalLine.findMany({
    where: { account: { code: { startsWith: `WALLET:${user.id}:` } } },
    orderBy: { id: "desc" },
    take: 40,
    include: { entry: { select: { kind: true, description: true, postedAt: true } }, account: { select: { code: true } } },
  });

  const catalog = await listCatalog({ activeOnly: true });
  const topup = catalog.find((p) => p.sku === "wallet.topup");
  const presets = (topup?.prices ?? []).map((p) => ({
    priceId: p.id,
    currency: p.currency,
    unitAmountMinor: p.unitAmountMinor,
    label: formatMoney(BigInt(p.unitAmountMinor), p.currency),
  }));

  const allowMock =
    process.env.NODE_ENV !== "production" &&
    process.env.FINANCE_TEST_ADAPTER === "1";

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{t("fin.wallet.title")}</h1>
        <p className="mt-1.5 text-sm text-slate-400">{t("fin.wallet.sub")}</p>
      </div>

      {balances.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface/60 p-6 text-sm text-slate-400">{t("fin.wallet.empty")}</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {balances.map((b) => (
            <div key={b.currency} className="noise hero-mesh rounded-2xl border border-line p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-white">{b.currency}</h2>
                <Badge tone="info">{b.HELD > 0n ? t("fin.wallet.fundsHeld") : t("fin.wallet.noHolds")}</Badge>
              </div>
              <p className="mt-3 text-3xl font-extrabold text-white">
                {formatMoney(b.CASH + b.PROMO + b.REFUND + b.MANUAL, b.currency)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                cash {formatMoney(b.CASH, b.currency)} · promo {formatMoney(b.PROMO, b.currency)} · refund {formatMoney(b.REFUND, b.currency)} · manual {formatMoney(b.MANUAL, b.currency)} · held {formatMoney(b.HELD, b.currency)}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-line p-6">
        <h2 className="mb-3 font-bold text-white">{t("fin.wallet.topup")}</h2>
        <WalletTopup
          presets={presets.map((p) => ({
            priceId: p.priceId,
            currency: p.currency,
            unitAmountMinor: p.unitAmountMinor.toString(),
            label: p.label,
          }))}
          allowMock={allowMock}
          locale={locale}
        />
        <p className="mt-2 text-xs text-slate-500">{t("fin.wallet.spendOrderNote")}</p>
      </div>

      <div className="rounded-2xl border border-line p-6">
        <h2 className="mb-3 font-bold text-white">{t("fin.wallet.ledger")}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-slate-400">
              <tr>
                <th className="p-2 text-left">When</th>
                <th className="p-2 text-left">Kind</th>
                <th className="p-2 text-left">Description</th>
                <th className="p-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {ledger.map((l) => (
                <tr key={l.id} className="border-t border-line">
                  <td className="p-2 text-xs text-slate-400">{l.entry.postedAt.toISOString().slice(0, 16).replace("T", " ")}</td>
                  <td className="p-2 text-xs">{l.entry.kind}</td>
                  <td className="p-2 text-slate-300">{l.entry.description ?? "—"}</td>
                  <td className={`p-2 text-right font-mono ${l.debitMinor > 0n ? "text-red-400" : "text-emerald-400"}`}>
                    {l.debitMinor > 0n ? "−" : "+"}
                    {formatMoney(l.debitMinor > 0n ? l.debitMinor : l.creditMinor, l.currency)}
                  </td>
                </tr>
              ))}
              {ledger.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-slate-400">No movements yet.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <Link href="/dashboard/billing" className="inline-block text-sm text-accent underline">
        ← Back to billing
      </Link>
    </div>
  );
}
