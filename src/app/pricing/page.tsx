import { getT } from "@/i18n";
import { db } from "@/lib/db";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/footer";
import { PricingCards } from "@/components/pricing-cards";
import { getSession } from "@/lib/auth";

export default async function PricingPage() {
  const { t } = await getT();
  const session = await getSession();
  const plans = await db.plan.findMany({ where: { active: true }, orderBy: { priceUsd: "asc" } });

  return (
    <div className="flex min-h-screen flex-col">
      <SiteNav />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            {t("pricingView.title")}
          </h1>
          <p className="mt-4 text-base text-slate-400">{t("pricingView.sub")}</p>
        </div>
        <div className="mt-14">
          <PricingCards
            plans={plans}
            ctaBase={session ? "/dashboard/billing/checkout" : undefined}
            ctaFixed={session ? undefined : "/register"}
          />
        </div>
        {!session ? (
          <p className="mt-8 text-center text-sm text-slate-500">{t("pricing.signInToUpgrade")}</p>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
