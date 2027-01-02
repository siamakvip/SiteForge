import type { Metadata } from "next";
import Link from "next/link";
import { maghaleEjare, pageMetaMap } from "@/sites/raahedad/content.en";
import { SiteFooter, SiteNav } from "@/sites/raahedad/components.en";

export const metadata: Metadata = pageMetaMap.maghale;

export default function MaghalePage() {
  return (
    <>
      <SiteNav />
      <main id="rd-main">
        <div className="u-container">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/en/raahedad/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/en/raahedad/maqalat/">Notes</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{maghaleEjare.title}</span>
          </nav>
          <article className="page-head" style={{ paddingBottom: 0 }}>
            <span className="art-tag">{maghaleEjare.hozeh}</span>
            <h1 style={{ marginTop: 14 }}>{maghaleEjare.title}</h1>
            <p className="art-meta">
              <span>{maghaleEjare.date}</span>
              <span aria-hidden="true">·</span>
              <span>Reading time: {maghaleEjare.read}</span>
              <span aria-hidden="true">·</span>
              <span>From the anonymised files of the real-estate practice</span>
            </p>
          </article>
        </div>

        <section style={{ borderTop: 0, paddingTop: "clamp(20px,3vw,36px)" }}>
          <div className="u-container">
            <div className="art-wrap">
              {maghaleEjare.intro.map((p, i) => (
                <p key={i}>{p}</p>
              ))}

              {maghaleEjare.sections.map((sec) => (
                <div key={sec.num} className="art-sec">
                  <span className="sec-num">{sec.num}</span>
                  <div>
                    <h2>{sec.title}</h2>
                    {sec.text.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                    {sec.ayat ? (
                      <figure className="ayat">
                        <blockquote>{sec.ayat.text}</blockquote>
                        <cite>— {sec.ayat.cite}</cite>
                      </figure>
                    ) : null}
                  </div>
                </div>
              ))}

              <div className="art-closing">
                {maghaleEjare.closing.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                <div style={{ display: "flex", gap: 12, marginTop: 20, flexWrap: "wrap" }}>
                  <Link href="/en/raahedad/moshavere/" className="btn btn-solid">
                    Book a deed-review meeting
                  </Link>
                  <Link href="/en/raahedad/maqalat/" className="btn btn-line">
                    Other notes
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
