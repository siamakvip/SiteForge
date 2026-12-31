import type { Metadata } from "next";
import { toFa } from "@/lib/fa";
import { pageMeta } from "@/lib/seo";
import { courses, pageMetaMap } from "@/sites/ravand-academy/content";
import { CoursesFilter, SiteFooter, SiteNav } from "@/sites/ravand-academy/components";

export const metadata: Metadata = pageMeta({
  site: "آکادمی رَوَند",
  ...pageMetaMap.courses,
  lang: "fa",
});

export default function CoursesPage() {
  return (
    <>
      <SiteNav />
      <main>
        <header className="u-container page-head">
          <p className="kicker">
            <b>{toFa(courses.length)}</b> دوره در سه مسیر، همه با سیلابس کامل
          </p>
          <h1>دوره‌ها</h1>
          <p className="lead">
            سیلابس، سطح، تاریخ شروع و هزینهٔ هر دوره از پیش نوشته شده است. با فیلترها دورهٔ
            مناسب‌تان را پیدا کنید؛ اگر مردد هستید، مشاورهٔ مسیر رایگان است.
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
