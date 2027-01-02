import type { Metadata } from "next";
import { pageMetaMap } from "@/sites/taskban/content.en";
import { PricingPanel, SiteFooter, SiteNav } from "@/sites/taskban/components.en";

export const metadata: Metadata = pageMetaMap.pricing;

export default function PricingEnPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>Pricing</h1>
          <p className="lead">
            Three plans, all in tomans through an Iranian bank gateway. Pay monthly, or annually
            with two months free; whenever you switch plans, the price difference is prorated by day.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: 0, paddingTop: 12 }}>
          <PricingPanel />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
