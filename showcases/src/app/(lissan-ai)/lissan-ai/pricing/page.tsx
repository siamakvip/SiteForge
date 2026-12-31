import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { pageMetaMap, pricing } from "@/sites/lissan-ai/content";
import { PricingTable, SiteFooter, SiteNav } from "@/sites/lissan-ai/components";

export const metadata: Metadata = pageMeta({
  site: "Lissan AI",
  ...pageMetaMap.pricing,
  lang: "en",
});

export default function PricingPage() {
  return (
    <>
      <SiteNav active="pricing" />
      <main>
        <header className="u-container" style={{ paddingTop: "clamp(40px, 6vw, 72px)" }}>
          <h1>Pricing</h1>
          <p className="lead" style={{ marginTop: 14 }}>
            {pricing.lead}
          </p>
        </header>

        <section className="u-container first">
          <PricingTable />
        </section>

        <section className="u-container">
          <div className="split">
            <div>
              <h2>{pricing.included.title}</h2>
              <p style={{ color: "var(--muted)", marginTop: 12, fontSize: 15 }}>
                Grounding behavior is not a paid add-on. The refusal rule, the citation format, and
                the trace format are identical on every tier.
              </p>
            </div>
            <ul className="limits-list">
              {pricing.included.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
