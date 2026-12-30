import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getPlanBySlug } from "@/modules/billing/billing-service";
import { CheckoutButton } from "@/components/checkout-button";
import { GrowthSlot } from "@/components/growth/growth-slot";
import { formatUsd } from "@/lib/utils";
import { ArrowLeft, Check } from "lucide-react";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ planSlug: string }>;
}) {
  const { planSlug } = await params;
  await requirePageUser();
  const { t, locale } = await getT();
  const plan = await getPlanBySlug(planSlug);
  if (!plan || !plan.active) notFound();

  const features = safeParse(plan.featuresJson);

  return (
    <div className="mx-auto max-w-lg">
      <Link
        href="/dashboard/billing"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-slate-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />
        {t("bill.title")}
      </Link>

      <div className="glass rounded-2xl p-7">
        <h1 className="text-xl font-bold text-white">{t("bill.checkoutTitle")}</h1>
        <p className="mt-1.5 text-sm text-slate-400">{t("bill.checkoutSub")}</p>

        <div className="mt-6 rounded-xl border border-line bg-white/[0.03] p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold text-white">{plan.name}</h2>
            <p className="text-xl font-extrabold text-white">
              {formatUsd(plan.priceUsd)}
              <span className="text-sm font-medium text-slate-400">{t("pricing.perMonth")}</span>
            </p>
          </div>
          <ul className="mt-4 space-y-2 text-sm text-slate-300">
            <li className="flex items-center gap-2.5">
              <Check className="h-4 w-4 shrink-0 text-emerald-400" />
              {plan.sitesLimit} {t("pricing.sites")}
            </li>
            <li className="flex items-center gap-2.5">
              <Check className="h-4 w-4 shrink-0 text-emerald-400" />
              {plan.agentTokenQuota.toLocaleString("en-US")} {t("pricing.tokensMo")}
            </li>
            {features.map((f) => (
              <li key={f} className="flex items-center gap-2.5">
                <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                {t(f as never)}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-line pt-5">
          <span className="text-sm font-medium text-slate-400">{t("bill.amount")}</span>
          <span className="text-lg font-extrabold text-white">{formatUsd(plan.priceUsd)}</span>
        </div>

        <div className="mt-6">
          <CheckoutButton planSlug={plan.slug} locale={locale} />
        </div>

        <p className="mt-4 text-center text-xs text-slate-500">{t("bill.mockNote")}</p>
      </div>

      {/* Growth engine — informational add-on suggestions BELOW the payment
          box (spec §5C: checkout offers must never complicate the payment
          flow or alter the order amount; these are plain links only). */}
      <GrowthSlot placement="checkout" variant="compact" limit={2} locale={locale} className="mt-6" />
    </div>
  );
}

function safeParse(json: unknown): string[] {
  // featuresJson is jsonb (an array); legacy string rows are still tolerated.
  if (Array.isArray(json)) return json.map(String);
  if (typeof json === "string") {
    try {
      const parsed = JSON.parse(json);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch { /* fall through */ }
  }
  return [];
}
