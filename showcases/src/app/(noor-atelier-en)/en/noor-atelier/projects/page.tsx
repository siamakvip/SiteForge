import type { Metadata } from "next";
import { pageMetaMap } from "@/sites/noor/content.en";
import { ProjectIndex, SiteFooter, SiteNav } from "@/sites/noor/components.en";

export const metadata: Metadata = pageMetaMap.projects;

export default function ProjectsPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <h1>Projects</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Everything we have built or have under way. Two project stories are written out in full; the rest are in progress.
          </p>
        </div>
        <section className="u-container" style={{ borderTop: "none" }}>
          <ProjectIndex />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
