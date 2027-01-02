import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap, yaddasht07 } from "@/sites/rokh-studio/content.en";
import { SiteFooter, SiteNav } from "@/sites/rokh-studio/components.en";

export const metadata: Metadata = pageMetaMap.article;

export default function RokhEnYaddasht07Page() {
  return (
    <>
      <SiteNav />
      <main id="rokh-main">
        <div className="u-container pagehead">
          <span className="idx">04 — Journal / Note 07</span>
          <h1>Why 80-page brand books fail</h1>
          <div className="article">
            <div className="art-meta">
              {yaddasht07.meta.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
            <p>{yaddasht07.lead}</p>

            {yaddasht07.sections.slice(0, 2).map((s) => (
              <div className="artsec" key={s.num}>
                <div className="artsec-head">
                  <span className="idx">{s.num}</span>
                  <h2 style={{ fontSize: "1.35rem" }}>{s.title}</h2>
                </div>
                {s.body.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            ))}

            <blockquote className="pullquote">{yaddasht07.pullquote}</blockquote>

            {yaddasht07.sections.slice(2).map((s) => (
              <div className="artsec" key={s.num}>
                <div className="artsec-head">
                  <span className="idx">{s.num}</span>
                  <h2 style={{ fontSize: "1.35rem" }}>{s.title}</h2>
                </div>
                {s.body.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            ))}

            <div className="artsec">
              <div className="artsec-head">
                <span className="idx">05</span>
                <h2 style={{ fontSize: "1.35rem" }}>In summary</h2>
              </div>
              <p>{yaddasht07.closing}</p>
            </div>
          </div>
        </div>

        <section className="u-container">
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link href="/en/rokh-studio/journal/" className="btn btn-line">
              Back to the journal
            </Link>
            <Link href="/en/rokh-studio/contact/" className="btn btn-solid">
              First meeting, no charge
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
