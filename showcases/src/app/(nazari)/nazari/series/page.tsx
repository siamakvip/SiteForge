import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { SiteFooter, SiteNav } from "@/sites/nazari/components";
import { pageMetaMap, series } from "@/sites/nazari/content";

export const metadata: Metadata = pageMetaMap.series;

export default function SeriesIndexPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <header className="u-container page-head">
          <h1>Series</h1>
          <p className="lead" style={{ marginTop: 16 }}>
            Five series made since 2015. Two are shown in full on this site; the others are archived in
            the studio.
          </p>
        </header>

        <section className="u-container" aria-label="Series index">
          <div className="idx">
            {series.map((s, i) => {
              const row = (
                <>
                  <div className="idx-year">{s.year}</div>
                  <div>
                    <div className="idx-title">{s.title}</div>
                    <p className="idx-note">{s.note}</p>
                  </div>
                  <div className="idx-side">
                    {s.frames}
                    {s.href ? (
                      <>
                        <br />
                        <span className="idx-cta">View series</span>
                      </>
                    ) : (
                      <>
                        <br />
                        Archived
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
            <Link href="/nazari/prints/" className="btn">
              Prints
            </Link>
            <Link href="/nazari/about/" className="btn">
              About the studio
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
