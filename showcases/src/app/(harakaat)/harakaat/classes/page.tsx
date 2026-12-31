import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { ClassIndex, SiteFooter, SiteNav } from "@/sites/harakaat/components";

export const metadata: Metadata = pageMeta({
  site: "استودیو حرکت",
  title: "کلاس‌ها و سطوح",
  description:
    "هفت کلاس در سه نوع قوت، هوازی و موبیلیتی؛ همه ۴۵ دقیقه با حداکثر ۱۲ نفر و فیلتر بر اساس نوع و سطح.",
  lang: "fa",
});

export default function ClassesPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container no-line">
          <h1>کلاس‌ها</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            هفت کلاس در سه نوع؛ همه ۴۵ دقیقه و حداکثر ۱۲ نفر. سطح هر کلاس را با نقطه‌ها می‌بینید:
            یک نقطه مقدماتی تا سه نقطه پیشرفته.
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
