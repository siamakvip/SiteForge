import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { pageMetaMap, research, researchStatement } from "@/sites/afaq-university/content";
import { SiteFooter, SiteNav } from "@/sites/afaq-university/components";

export const metadata: Metadata = pageMeta({
  site: "دانشگاه آفاق",
  ...pageMetaMap.pajohesh,
  lang: "fa",
});

export default function PajoheshPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>پژوهش</h1>
          <p className="lead">
            پژوهش در آفاق کوچک اما عمیق است: هر سال چند موضوع مشخص، با گروه‌های چهار تا شش‌نفره،
            و خروجی‌ای که در شهر به کار می‌آید؛ نه بیشتر، اما تا آخر.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="sec-head">
            <div>
              <h2>سه پروژهٔ منتخب</h2>
              <p>پروژه‌های جاری با همکاری بیرون از دانشگاه.</p>
            </div>
            <Link href="/afaq-university/faculties/" className="sec-link">
              دانشکده‌های مربوط
            </Link>
          </div>
          {research.map((r, i) => (
            <Reveal key={r.num} delay={i * 40}>
              <article className="rrow">
                <span className="rnum">{r.num}</span>
                <div>
                  <h3>{r.title}</h3>
                  <p>{r.desc}</p>
                  <p className="rmeta">{r.meta}</p>
                </div>
                <span className="rtag">{r.group.split(" — ")[0]}</span>
              </article>
            </Reveal>
          ))}
        </section>

        <section className="statement">
          <div className="u-container">
            <Reveal>
              <blockquote>
                {researchStatement.quote}
                <cite>— {researchStatement.cite}</cite>
              </blockquote>
            </Reveal>
          </div>
        </section>

        <section className="u-container">
          <p style={{ marginBottom: 18 }}>
            گزارش کوتاه هر پروژه پس از پایان، در قالب یک خلاصهٔ دوسویهٔ فارسی منتشر می‌شود و در
            کتابخانهٔ مرکزی نگه داشته می‌شود؛ اطلاع‌رسانی نتایج از طریق بخش اخبار انجام می‌گیرد.
          </p>
          <div className="hero-actions" style={{ marginTop: 0 }}>
            <Link href="/afaq-university/akhbar/" className="btn btn-line">
              اخبار پژوهشی
            </Link>
            <Link href="/afaq-university/pardis/" className="btn btn-line">
              کتابخانهٔ مرکزی
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
