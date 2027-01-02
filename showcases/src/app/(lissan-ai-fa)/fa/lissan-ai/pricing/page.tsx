import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { pageMetaMap, pricing } from "@/sites/lissan-ai/content.fa";
import { PricingTable, SiteFooter, SiteNav } from "@/sites/lissan-ai/components.fa";

export const metadata: Metadata = pageMeta({
  site: "Lissan AI",
  ...pageMetaMap.pricing,
  lang: "fa",
});

export default function PricingFaPage() {
  return (
    <>
      <SiteNav active="pricing" />
      <main>
        <header className="u-container" style={{ paddingTop: "clamp(40px, 6vw, 72px)" }}>
          <h1>قیمت‌گذاری</h1>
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
                رفتار تکیه بر بازیابی، افزودهٔ پولی نیست. قاعدهٔ امتناع، قالب استناد و قالب ردیابی در
                همهٔ ردیف‌ها یکسان است.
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
