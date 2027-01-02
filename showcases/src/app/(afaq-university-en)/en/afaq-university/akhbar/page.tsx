import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { pageMetaMap } from "@/sites/afaq-university/content.en";
import { NewsArchive, SiteFooter, SiteNav } from "@/sites/afaq-university/components.en";

export const metadata: Metadata = pageMeta({
  site: "Afaq University",
  ...pageMetaMap.akhbar,
  lang: "en",
});

export default function AkhbarPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>News and events</h1>
          <p className="lead">
            The official archive of the university's news, events and announcements; the latest
            items sit at the top of the list.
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
