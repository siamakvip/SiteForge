import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { ReportIndex, RiskNote, SiteFooter, SiteNav } from "@/sites/sarmaye-negar/components";
import { archiveNote, brand, pageMetaMap } from "@/sites/sarmaye-negar/content";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: pageMetaMap.didgahha.title,
  description: pageMetaMap.didgahha.description,
  lang: "fa",
});

export default function DidgahhaPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 26px" }}>
          <h1>دیدگاه‌ها</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            گزارش فصل‌نامهٔ «{brand.reportName}»: هر شماره سه بخش دارد — عدد، تفسیر، جمع‌بندی — و
            پیوست متدولوژی باز می‌کند که چطور به آن اعداد رسیده‌ایم. فیلتر موضوع در زیر، فهرست را
            کوتاه می‌کند.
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
