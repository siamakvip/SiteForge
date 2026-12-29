import { getT } from "@/i18n";
import { db } from "@/lib/db";
import { PubShell } from "@/components/pub-shell";
import { PubPlans } from "@/components/pub-plans";
import { getSession } from "@/lib/auth";

export default async function PricingPage() {
  const { t } = await getT();
  const session = await getSession();
  const plans = await db.plan.findMany({ where: { active: true }, orderBy: { priceUsd: "asc" } });

  return (
    <PubShell>
      <div className="page-head">
        <span className="kicker">
          <i></i>
          <span>{t("pr.kicker")}</span>
        </span>
        <h1>{t("pricingView.title")}</h1>
        <p>{t("pricingView.sub")}</p>
      </div>
      <PubPlans
        plans={plans}
        ctaBase={session ? "/dashboard/billing/checkout" : undefined}
        ctaFixed={session ? undefined : "/register"}
      />
      {!session ? <p className="mt-8 text-center text-sm" style={{ color: "#6F727A" }}>{t("pricing.signInToUpgrade")}</p> : null}
    </PubShell>
  );
}
