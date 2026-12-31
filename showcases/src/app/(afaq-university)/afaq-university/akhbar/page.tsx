import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { pageMetaMap } from "@/sites/afaq-university/content";
import { NewsArchive, SiteFooter, SiteNav } from "@/sites/afaq-university/components";

export const metadata: Metadata = pageMeta({
  site: "دانشگاه آفاق",
  ...pageMetaMap.akhbar,
  lang: "fa",
});

export default function AkhbarPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>اخبار و رویدادها</h1>
          <p className="lead">
            آرشیو رسمی خبرها، رویدادها و اطلاعیه‌های دانشگاه؛ آخرین داده‌ها بالای فهرست قرار دارند.
          </p>
        </div>
        <section className="u-container" style={{ borderTop: "none" }}>
          <NewsArchive />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
