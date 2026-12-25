import Link from "next/link";
import { getT } from "@/i18n";
import { formatUsd } from "@/lib/utils";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Plan } from "@/generated/prisma/client";

/**
 * Server-rendered pricing grid shared by the landing page, /pricing and
 * /dashboard/billing. Plan feature strings that match a `feat.*` dictionary
 * key are translated; unknown strings fall back to the raw value.
 */
export async function PricingCards({
  plans,
  ctaBase,
  ctaFixed,
  currentSlug,
}: {
  plans: Plan[];
  /** href = `${ctaBase}/${plan.slug}` (e.g. /dashboard/billing/checkout) */
  ctaBase?: string;
  /** fixed href for all cards (e.g. /register on public pages) */
  ctaFixed?: string;
  currentSlug?: string | null;
}) {
  const { t } = await getT();

  const popularSlug = plans.find((p) => p.slug === "starter")?.slug;

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {plans.map((plan) => {
        const isCurrent = currentSlug === plan.slug;
        const href = ctaFixed ?? (ctaBase ? `${ctaBase}/${plan.slug}` : "#");
        const features = safeParseFeatures(plan.featuresJson);
        const popular = plan.slug === popularSlug;

        return (
          <div
            key={plan.id}
            className={cn(
              "card-hover relative flex flex-col rounded-2xl border bg-surface/60 p-6",
              popular
                ? "border-accent/50 shadow-[0_0_60px_rgba(99,102,241,0.15)]"
                : "border-line"
            )}
          >
            {popular ? (
              <span className="btn-grad absolute -top-3 start-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-[11px] font-semibold text-white rtl:translate-x-1/2">
                {t("pricing.popular")}
              </span>
            ) : null}

            <h3 className="text-lg font-bold text-white">{plan.name}</h3>
            <div className="mt-3 flex items-baseline gap-1">
              <span className="text-4xl font-extrabold text-white">
                {formatUsd(plan.priceUsd)}
              </span>
              <span className="text-sm text-slate-400">{t("pricing.perMonth")}</span>
            </div>
            {plan.priceUsd === 0 ? (
              <p className="mt-1 text-xs text-emerald-300">{t("pricing.free")}</p>
            ) : (
              <p className="mt-1 text-xs text-transparent">{plan.name}</p>
            )}

            <ul className="mt-6 flex-1 space-y-3 text-sm">
              <li className="flex items-center gap-2.5 text-slate-300">
                <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                {plan.sitesLimit} {t("pricing.sites")}
              </li>
              <li className="flex items-center gap-2.5 text-slate-300">
                <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                {plan.agentTokenQuota.toLocaleString("en-US")} {t("pricing.tokensMo")}
              </li>
              {features.map((f) => (
                <li key={f} className="flex items-center gap-2.5 text-slate-300">
                  <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                  {t(f as never)}
                </li>
              ))}
            </ul>

            <div className="mt-7">
              {isCurrent ? (
                <span className="flex h-11 w-full items-center justify-center rounded-xl border border-line bg-white/[0.04] text-sm font-medium text-slate-400">
                  {t("pricing.current")}
                </span>
              ) : (
                <Link
                  href={href}
                  className={cn(
                    "flex h-11 w-full items-center justify-center rounded-xl text-sm font-semibold transition-all active:scale-[0.98]",
                    popular
                      ? "btn-grad text-white"
                      : "border border-line bg-white/[0.03] text-slate-200 hover:bg-white/[0.07]"
                  )}
                >
                  {ctaBase ? t("pricing.upgrade") : t("pricing.choose")}
                </Link>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function safeParseFeatures(json: unknown): string[] {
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
