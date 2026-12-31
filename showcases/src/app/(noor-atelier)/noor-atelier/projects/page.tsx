import type { Metadata } from "next";
import { pageMetaMap } from "@/sites/noor/content";
import { ProjectIndex, SiteFooter, SiteNav } from "@/sites/noor/components";

export const metadata: Metadata = pageMetaMap.projects;

export default function ProjectsPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <h1>پروژه‌ها</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            همهٔ کارهایی که اجرا کرده‌ایم یا در دست اجرا داریم. روایت دو پروژه را کامل نوشته‌ایم؛ بقیه در حال اجراست.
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
