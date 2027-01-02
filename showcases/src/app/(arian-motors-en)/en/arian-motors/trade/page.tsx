import type { Metadata } from "next";
import { pageMetaMap, tradeNote } from "@/sites/arian-motors/content.en";
import { SiteFooter, SiteNav, TradeEstimator } from "@/sites/arian-motors/components.en";

export const metadata: Metadata = pageMetaMap.trade;

export default function TradePage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 28px" }}>
          <p className="eyebrow">Trade-in and cash purchase</p>
          <h1>Appraise your car</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Enter the model, year and mileage to see the gallery's acceptance range. The estimate is
            rule-based and backed by an in-house table; the final figure is quoted after an in-person
            viewing.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <TradeEstimator />
        </section>

        <section className="u-container">
          <figure className="about-img">
            <img
              src="/img/arian/trade-yard.webp"
              alt="The trade-in handover yard at Arian Motors"
              loading="lazy"
              width={900}
              height={675}
            />
            <figcaption>Trade-in yard — viewing and handover the same day</figcaption>
          </figure>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 16 }}>
            {tradeNote} Cars with a shared title or heavy unpaid fines are appraised together with our
            legal examiner.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
