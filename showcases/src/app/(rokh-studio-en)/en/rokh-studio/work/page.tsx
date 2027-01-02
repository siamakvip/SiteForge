import type { Metadata } from "next";
import { pageMetaMap } from "@/sites/rokh-studio/content.en";
import { SiteFooter, SiteNav, WorkTable } from "@/sites/rokh-studio/components.en";
import { work } from "@/sites/rokh-studio/content.en";

export const metadata: Metadata = pageMetaMap.work;

export default function RokhEnWorkPage() {
  return (
    <>
      <SiteNav />
      <main id="rokh-main">
        <div className="u-container pagehead">
          <span className="idx">01 — Work Index</span>
          <h1>Every project, numbered.</h1>
          <p className="lead">
            {work.length} projects delivered or in progress, with number, field and year. Hovering
            a row keeps the project cover beside the cursor; with a keyboard, the thumbnail appears
            inside the row. Clicking a row opens the project summary.
          </p>
        </div>
        <section className="u-container">
          <WorkTable rows={work} filterable />
          <p className="mono" style={{ marginTop: 14 }}>
            The covers are flat-lit studio shots; each project&apos;s scope details are in the
            summary window.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
