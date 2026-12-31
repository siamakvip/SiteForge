import type { Metadata } from "next";
import { pageMetaMap, tradeNote } from "@/sites/arian-motors/content";
import { SiteFooter, SiteNav, TradeEstimator } from "@/sites/arian-motors/components";

export const metadata: Metadata = pageMetaMap.trade;

export default function TradePage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 28px" }}>
          <p className="eyebrow">معاوضه و خرید نقدی</p>
          <h1>ارزیابی خودروی شما</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            مدل، سال و کارکرد را وارد کنید تا بازهٔ پذیرش گالری را ببینید. تخمین قاعده‌مند است و بر
            پایهٔ جدول داخلی؛ عدد نهایی بعد از بازدید حضوری اعلام می‌شود.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <TradeEstimator />
        </section>

        <section className="u-container">
          <figure className="about-img">
            <img
              src="/img/arian/trade-yard.webp"
              alt="محوطهٔ تحویل و معاوضهٔ خودروها در گالری آریان"
              loading="lazy"
              width={900}
              height={675}
            />
            <figcaption>محوطهٔ معاوضه — بازدید و تحویل در همان روز</figcaption>
          </figure>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 16 }}>
            {tradeNote} برای خودروهای دارای سند مشترک یا خلافی سنگین، ارزیابی با کارشناس حقوقی انجام
            می‌شود.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
