import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { listPlans, getCurrentSubscription } from "@/modules/billing/billing-service";
import { PricingCards } from "@/components/pricing-cards";
import { Badge } from "@/components/ui/badge";
import { subKey } from "@/i18n/client";
import { formatDate, formatUsd } from "@/lib/utils";
import { Info } from "lucide-react";

export default async function BillingPage() {
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const [sub, plans] = await Promise.all([
    getCurrentSubscription(user.id),
    listPlans(),
  ]);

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

      {/* Plans */}
      <div>
        <h2 className="mb-4 text-sm font-semibold text-white">{t("bill.changePlan")}</h2>
        <PricingCards plans={plans} ctaBase="/dashboard/billing/checkout" currentSlug={sub?.plan.slug ?? null} />
      </div>

      {/* Mock note */}
      <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface/60 p-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
        <p className="text-sm text-slate-400">{t("bill.mockNote")}</p>
      </div>
    </div>
  );
}
