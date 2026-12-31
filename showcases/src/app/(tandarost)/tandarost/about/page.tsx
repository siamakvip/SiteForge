import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { about, brand } from "@/sites/tandarost/content";
import { SiteFooter, SiteNav } from "@/sites/tandarost/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: "دربارهٔ کلینیک",
  description:
    "داستان کلینیک تندرست از ۱۳۹۴ در سعادت‌آباد؛ سه قاعدهٔ ثابت کار، ساختمان و تیمی که هر آزمایش را توضیح می‌دهد.",
  lang: "fa",
});

export default function AboutPage() {
  return (
    <>
      <SiteNav />
      <main id="tnd-main">
        <section className="u-container" style={{ paddingBottom: 0 }}>
          <div className="sec-head">
            <span className="kicker">دربارهٔ ما</span>
            <h1>{about.title}</h1>
            <p className="lead" style={{ marginTop: 12 }}>
              {about.lead}
            </p>
          </div>
        </section>

        <section className="u-container" style={{ paddingTop: 24 }}>
          <div className="stats">
            {about.stats.map((s) => (
              <div key={s.label} className="stat">
                <b>{s.value}</b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="spec-split">
            <div>
              {about.story.map((p) => (
                <p key={p.slice(0, 24)} style={{ marginBottom: 14 }}>
                  {p}
                </p>
              ))}
            </div>
            <Reveal>
              <div className="quote-block">
                <blockquote>{about.quote.text}</blockquote>
                <cite>— {about.quote.cite}</cite>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="band">
          <div className="u-container">
            <div className="sec-head">
              <h2>سه قاعدهٔ ثابت</h2>
            </div>
            <div className="promises">
              {brand.promises.map((p, i) => (
                <Reveal key={p.title} delay={i * 60}>
                  <div className="promise">
                    <h3>{p.title}</h3>
                    <p>{p.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>ساختمان و فضا</h2>
          </div>
          <p className="lead" style={{ maxWidth: "68ch" }}>
            {about.space}
          </p>
          <div className="img-row" style={{ marginTop: 26 }}>
            {about.images.map((im) => (
              <figure key={im.src}>
                <img src={im.src} alt={im.alt} width={1152} height={864} loading="lazy" />
                <figcaption>{im.caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link href="/tandarost/nobat/" className="btn btn-solid">
              گرفتن نوبت
            </Link>
            <Link href="/tandarost/doctors/" className="btn btn-line">
              دیدن پزشکان
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
