import type { Metadata } from "next";
import Link from "next/link";
import { guideSteps, pageMetaMap } from "@/sites/taskban/content.en";
import { CtaBand, DocsGrid, SiteFooter, SiteNav } from "@/sites/taskban/components.en";

export const metadata: Metadata = pageMetaMap.rahnama;

export default function GuideEnPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>Getting started</h1>
          <p className="lead">
            From an empty space to a board full of work takes four steps — about four minutes in
            total. After that, the short docs cover the details right where you need them.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: 0, paddingTop: 12 }}>
          {guideSteps.map((s) => (
            <div className="gstep" key={s.num}>
              <span className="num">{s.num}</span>
              <div>
                <h2>{s.title}</h2>
                <p>{s.text}</p>
                <p className="ghint">{s.hint}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>Short docs</h2>
            <p>
              The four topics we get asked about most; the rest of the guide lives inside the
              product, written next to each feature.
            </p>
          </div>
          <DocsGrid />
          <p style={{ marginTop: 26, color: "var(--muted)", fontSize: 15 }}>
            If your question isn&apos;t covered here, ask us from the <Link href="/en/taskban/contact/" style={{ color: "var(--accent-deep)" }}>contact page</Link> — we usually reply within one business day.
          </p>
        </section>

        <CtaBand />
      </main>
      <SiteFooter />
    </>
  );
}
