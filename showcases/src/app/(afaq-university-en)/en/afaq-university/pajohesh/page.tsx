import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { pageMetaMap, research, researchStatement } from "@/sites/afaq-university/content.en";
import { SiteFooter, SiteNav } from "@/sites/afaq-university/components.en";

export const metadata: Metadata = pageMeta({
  site: "Afaq University",
  ...pageMetaMap.pajohesh,
  lang: "en",
});

export default function PajoheshPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>Research</h1>
          <p className="lead">
            Research at Afaq is small but deep: a few defined topics each year, in teams of four to
            six, with output that is put to use in the city; not more, but all the way through.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="sec-head">
            <div>
              <h2>Three selected projects</h2>
              <p>Current projects in partnership with organisations outside the university.</p>
            </div>
            <Link href="/en/afaq-university/faculties/" className="sec-link">
              The faculties involved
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
            After each project ends, a short report is published as a two-sided Persian-language
            summary and kept in the Central Library; results are announced through the news section.
          </p>
          <div className="hero-actions" style={{ marginTop: 0 }}>
            <Link href="/en/afaq-university/akhbar/" className="btn btn-line">
              Research news
            </Link>
            <Link href="/en/afaq-university/pardis/" className="btn btn-line">
              Central Library
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
