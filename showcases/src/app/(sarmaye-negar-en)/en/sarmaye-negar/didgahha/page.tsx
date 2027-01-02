import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { ReportIndex, RiskNote, SiteFooter, SiteNav } from "@/sites/sarmaye-negar/components.en";
import { archiveNote, brand, pageMetaMap } from "@/sites/sarmaye-negar/content.en";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: pageMetaMap.didgahha.title,
  description: pageMetaMap.didgahha.description,
  lang: "en",
});

export default function DidgahhaPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 26px" }}>
          <h1>Perspectives</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            The quarterly report “{brand.reportName}”: every issue has three parts — the number,
            the interpretation, the wrap-up — and opens a methodology appendix showing how we
            arrived at those numbers. The topic filter below shortens the list.
          </p>
        </div>

        <section className="no-line u-container" style={{ paddingTop: 26 }}>
          <ReportIndex />
        </section>

        <section className="u-container" style={{ paddingTop: 30 }}>
          <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 22 }}>{archiveNote}</p>
          <RiskNote />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
