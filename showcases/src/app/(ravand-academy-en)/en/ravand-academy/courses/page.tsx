import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { courses, pageMetaMap } from "@/sites/ravand-academy/content.en";
import { CoursesFilter, SiteFooter, SiteNav } from "@/sites/ravand-academy/components.en";

export const metadata: Metadata = pageMeta({
  site: "Ravand Academy",
  ...pageMetaMap.courses,
  lang: "en",
});

export default function CoursesPage() {
  return (
    <>
      <SiteNav />
      <main>
        <header className="u-container page-head">
          <p className="kicker">
            <b>{courses.length}</b> courses across three tracks, all with a full syllabus
          </p>
          <h1>Courses</h1>
          <p className="lead">
            Every course's syllabus, level, start date and fee are written out in advance. Use the
            filters to find the right course; if you're unsure, track advising is free.
          </p>
        </header>
        <section style={{ paddingTop: 0, paddingBottom: "clamp(40px, 7vw, 84px)" }}>
          <div className="u-container">
            <CoursesFilter />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
