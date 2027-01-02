import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { RiskNote, SiteFooter, SiteNav, SlowCalculator } from "@/sites/sarmaye-negar/components.en";
import { brand, calculator, pageMetaMap } from "@/sites/sarmaye-negar/content.en";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: pageMetaMap.mohasebe.title,
  description: pageMetaMap.mohasebe.description,
  lang: "en",
});

export default function MohasebePage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 26px" }}>
          <h1>{brand.toolName}</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            {calculator.intro}
          </p>
        </div>

        <section className="no-line u-container" style={{ paddingBottom: 0 }}>
          <SlowCalculator />
        </section>

        <section className="u-container">
          <div className="duo">
            <div>
              <h2>From number to decision</h2>
              <p style={{ marginTop: 12 }}>
                The calculator only compounds one fixed rate; the market does not behave that way.
                If the output of this page becomes the basis of a major decision, test it against
                drawdown-and-recovery scenarios with a fee-only advisor before acting. The first
                session at Sarmaye-negar is free of charge.
              </p>
              <div style={{ display: "flex", gap: 12, marginTop: 20, flexWrap: "wrap" }}>
                <Link href="/en/sarmaye-negar/contact/" className="btn btn-solid">
                  Request the first session
                </Link>
                <Link href="/en/sarmaye-negar/didgahha/" className="btn btn-line">
                  The analytical reports
                </Link>
              </div>
            </div>
            <RiskNote />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
