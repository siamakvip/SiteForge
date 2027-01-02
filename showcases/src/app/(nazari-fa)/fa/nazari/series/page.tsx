import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { SiteFooter, SiteNav } from "@/sites/nazari/components.fa";
import { pageMetaMap, series } from "@/sites/nazari/content.fa";
import { toFa } from "@/lib/fa";

export const metadata: Metadata = pageMetaMap.series;

export default function SeriesIndexPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <header className="u-container page-head">
          <h1>سری‌ها</h1>
          <p className="lead" style={{ marginTop: 16 }}>
            پنج سری از ۱۳۹۴ تاکنون. دو سری در این سایت کامل منتشر شده‌اند؛ بقیه در آرشیو استودیو
            هستند.
          </p>
        </header>

        <section className="u-container" aria-label="فهرست سری‌ها">
          <div className="idx">
            {series.map((s, i) => {
              const row = (
                <>
                  <div className="idx-year">{toFa(s.year)}</div>
                  <div>
                    <div className="idx-title">{s.title}</div>
                    <p className="idx-note">{s.note}</p>
                  </div>
                  <div className="idx-side">
                    {`${toFa(s.frames)} قاب`}
                    {s.href ? (
                      <>
                        <br />
                        <span className="idx-cta">دیدن سری</span>
                      </>
                    ) : (
                      <>
                        <br />
                        آرشیو شده
                      </>
                    )}
                  </div>
                </>
              );
              return (
                <Reveal key={s.slug} delay={i * 40}>
                  {s.href ? (
                    <Link href={s.href} className="idx-row">
                      {row}
                    </Link>
                  ) : (
                    <div className="idx-row">{row}</div>
                  )}
                </Reveal>
              );
            })}
          </div>
        </section>

        <section className="u-container" style={{ paddingTop: 32, paddingBottom: 64 }}>
          <div className="cta-row" style={{ marginTop: 0 }}>
            <Link href="/fa/nazari/prints/" className="btn">
              چاپ‌ها
            </Link>
            <Link href="/fa/nazari/about/" className="btn">
              دربارهٔ استودیو
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
