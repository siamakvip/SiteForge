import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { facts, hero, passportSection, quote } from "@/sites/zarrineh/content";
import { HomeCollectionPreview, SiteFooter, SiteNav } from "@/sites/zarrineh/components";

export const metadata: Metadata = pageMeta({
  site: "زرینه",
  title: "کارگاه جواهرات سه‌نسلی، بازار طلای تهران",
  description:
    "جواهرسازی با ترکیب کار دست و CAD؛ هر قطعه سری‌نمبر و شناسنامهٔ ماتری دارد. تخصص ما رینگ سفارشی با نقشهٔ شماست.",
  lang: "fa",
  ogImage: "/img/zarrineh/hero-macro.webp",
});

export default function HomePage() {
  return (
    <>
      <SiteNav />
      <main>
        {/* Hero ماکرو وسط‌چین */}
        <div className="u-container hero">
          <p className="kicker">{hero.kicker}</p>
          <h1>{hero.title}</h1>
          <p className="lead">{hero.lead}</p>
          <figure className="hero-frame">
            <img src={hero.image.src} alt={hero.image.alt} width={1344} height={768} />
          </figure>
          <p className="hero-cap">{hero.caption}</p>
          <div className="hero-meta">
            {hero.meta.map((m) => (
              <span key={m}>{m}</span>
            ))}
          </div>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 30, flexWrap: "wrap" }}>
            <Link href="/zarrineh/collections/" className="btn btn-solid">
              دیدن کالکشن‌ها
            </Link>
            <Link href="/zarrineh/atelier/" className="btn btn-line">
              سفارش طراحی
            </Link>
          </div>
        </div>

        {/* شناسنامهٔ ماتری */}
        <section>
          <div className="u-container two-col">
            <Reveal>
              <h2>{passportSection.title}</h2>
              {passportSection.text.map((t, i) => (
                <p key={i} style={{ color: i === 0 ? "var(--ink)" : "var(--muted)", marginTop: 12 }}>
                  {t}
                </p>
              ))}
              <Link
                href={passportSection.link.href}
                style={{ color: "var(--accent)", fontSize: 14, display: "inline-block", marginTop: 18 }}
              >
                {passportSection.link.label} ←
              </Link>
            </Reveal>
            <Reveal delay={80}>
              <table className="spec-table" aria-label="نمونهٔ شناسنامهٔ ماتری">
                <tbody>
                  <tr>
                    <td colSpan={2} className="spec-title">
                      نمونه — انگشتر آوا
                    </td>
                  </tr>
                  <tr>
                    <td>وزن</td>
                    <td>۴٫۸۵ گرم</td>
                  </tr>
                  <tr>
                    <td>عیار</td>
                    <td>۱۸ عیار</td>
                  </tr>
                  <tr>
                    <td>نگین</td>
                    <td>برلیان ۰٫۲۱ قیراط</td>
                  </tr>
                  <tr>
                    <td>سری‌نمبر</td>
                    <td dir="ltr">ZR-۱۴۰۴-۰۲۱۷</td>
                  </tr>
                </tbody>
              </table>
            </Reveal>
          </div>
        </section>

        {/* ردیف‌های افقی کالکشن */}
        <section>
          <div className="u-container">
            <div className="sec-head">
              <h2>در ویترین، این هفته</h2>
              <p>با انگشت به چپ و راست بکشید؛ هر قطعه وزن و عیارش را نشان می‌دهد.</p>
            </div>
            <HomeCollectionPreview />
          </div>
        </section>

        <section className="quote">
          <div className="u-container">
            <Reveal>
              <blockquote>
                {quote.text}
                <cite>— {quote.cite}</cite>
              </blockquote>
            </Reveal>
          </div>
        </section>

        <section>
          <div className="u-container facts">
            {facts.map((f) => (
              <Reveal key={f.num}>
                <div className="fact">
                  <b>{f.num}</b>
                  <span>{f.label}</span>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
