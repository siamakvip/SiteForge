import type { Metadata } from "next";
import { ClassIndex, SiteFooter, SiteNav } from "@/sites/harakaat/components.en";
import { pageMetaMap } from "@/sites/harakaat/content.en";

export const metadata: Metadata = pageMetaMap.classes;

export default function ClassesPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container no-line">
          <h1>Classes</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Seven classes across three types; all 45 minutes and capped at 12 people. Each
            class&apos;s level shows as dots: one dot for beginner up to three for advanced.
          </p>
        </section>
        <section className="u-container no-line">
          <ClassIndex />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
