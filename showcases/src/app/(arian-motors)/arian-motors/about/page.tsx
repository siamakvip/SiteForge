import type { Metadata } from "next";
import { Reveal } from "@/lib/ui";
import { aboutStats, experts, pageMetaMap, pricingPolicy, steps } from "@/sites/arian-motors/content";
import { SiteFooter, SiteNav } from "@/sites/arian-motors/components";

export const metadata: Metadata = pageMetaMap.about;

export default function AboutPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 28px" }}>
          <p className="eyebrow">دربارهٔ گالری آریان</p>
          <h1>برگهٔ تست، به‌جای قول شفاهی</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            گالری آریان از سال ۱۳۹۲ در اتوبان تهران–کرج کار می‌کند؛ ۲۱ تخت نمایش، سه کارشناس ثابت و
            یک سیاست قیمت مکتوب. خریدار خودروی دست‌دوم یا وارداتی، پیش از پرداخت، گزارش کامل هر
            خودرو را می‌بیند.
          </p>
          <div className="hero-stats cols-3" style={{ maxWidth: 680 }}>
            {aboutStats.map((s) => (
              <div className="stat" key={s.label}>
                <b>{s.value}</b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        <section className="u-container">
          <div className="sec-head">
            <h2>کارشناسان گالری</h2>
          </div>
          <div>
            {experts.map((e, i) => (
              <Reveal key={e.name} delay={i * 50}>
                <div className="expert-row">
                  <div className="who">
                    <b>{e.name}</b>
                    <span>{e.role}</span>
                  </div>
                  <p className="note">{e.note}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>سیاست قیمت شفاف</h2>
          </div>
          <div>
            {pricingPolicy.map((p, i) => (
              <div className="policy-row" key={i}>
                <span className="num">۰{i + 1}</span>
                <p>{p}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>مسیر هر خودرو تا تخت نمایش</h2>
          </div>
          <div>
            {steps.map((s, i) => (
              <Reveal key={s.num} delay={i * 40}>
                <div className="step">
                  <span className="num">{s.num}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container">
          <figure className="about-img">
            <img
              src="/img/arian/workshop.webp"
              alt="کارشناسی بدنه و موتور در کارگاه گالری آریان"
              loading="lazy"
              width={900}
              height={675}
            />
            <figcaption>کارگاه کارشناسی — ضخامت‌سنجی رنگ و بازدید تخت فنی</figcaption>
          </figure>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
