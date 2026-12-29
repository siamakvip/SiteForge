import Link from "next/link";
import { getT } from "@/i18n";
import { formatUsd } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { Plan } from "@/generated/prisma/client";

/**
 * Public pricing grid in the approved étude card style (white cards on
 * cream, featured plan in charcoal with the sky badge). Data comes from the
 * real Plan rows — no invented prices or features.
 */
function safeParseFeatures(json: unknown): string[] {
  if (Array.isArray(json)) return json.map(String);
  if (typeof json === "string") {
    try {
      const parsed = JSON.parse(json);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      /* fall through */
    }
  }
  return [];
}

function Tick({ dark }: { dark?: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path
        d="M2.5 7.5L5.5 10.5L11.5 3.5"
        stroke={dark ? "#83C5F2" : "#24658B"}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export async function PubPlans({
  plans,
  ctaBase,
  ctaFixed = "/register",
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
    <div className="plans">
      {plans.map((plan) => {
        const dark = plan.slug === popularSlug;
        const features = safeParseFeatures(plan.featuresJson);
        const isCurrent = currentSlug === plan.slug;
        const href = ctaFixed ?? (ctaBase ? `${ctaBase}/${plan.slug}` : "#");
        return (
          <div key={plan.id} className={cn("plan", dark && "dark")}>
            <div className="nm">
              <span>{plan.name}</span>
              {dark ? <span className="badge">{t("pr.badge")}</span> : null}
            </div>
            <div className="pr">
              {plan.priceUsd === 0 ? (
                <>
                  <b>0</b> <span>{t("pricing.free")}</span>
                </>
              ) : (
                <>
                  <b>{formatUsd(plan.priceUsd)}</b> <span>{t("pricing.perMonth")}</span>
                </>
              )}
            </div>
            <ul>
              <li>
                <Tick dark={dark} />
                <span>
                  {plan.sitesLimit} {t("pricing.sites")}
                </span>
              </li>
              <li>
                <Tick dark={dark} />
                <span>
                  {plan.agentTokenQuota.toLocaleString("en-US")} {t("pricing.tokensMo")}
                </span>
              </li>
              {features.map((f) => (
                <li key={f}>
                  <Tick dark={dark} />
                  <span>{t(f as never)}</span>
                </li>
              ))}
            </ul>
            {isCurrent ? (
              <span className="btn cta out" aria-disabled="true">
                <span>{t("pricing.current")}</span>
              </span>
            ) : (
              <Link href={href} className={cn("btn", "cta", !dark && "out")}>
                <span>{ctaBase ? t("pricing.upgrade") : t("pricing.choose")}</span>
              </Link>
            )}
            {dark ? <span className="quiet">{t("pr.quiet")}</span> : null}
          </div>
        );
      })}
    </div>
  );
}
