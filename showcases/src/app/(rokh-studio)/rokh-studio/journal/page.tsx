import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { toFa } from "@/lib/fa";
import { journal } from "@/sites/rokh-studio/content";
import { SiteFooter, SiteNav } from "@/sites/rokh-studio/components";

export const metadata: Metadata = pageMeta({
  site: "استودیو رُخ",
  title: "ژورنال",
  description: "یادداشت‌های شماره‌خوردهٔ استودیو رُخ دربارهٔ برندینگ و طراحی محصول.",
  lang: "fa",
});

export default function RokhJournalPage() {
  return (
    <>
      <SiteNav />
      <main id="rokh-main">
        <div className="u-container pagehead">
          <span className="idx">۰۴ — ژورنال</span>
          <h1>یادداشت‌های استودیو.</h1>
          <p className="lead">
            {toFa(journal.length)} یادداشت در این فهرست ثبت شده است؛ هر یادداشت شماره دارد و از
            یک پروژهٔ واقعی یا یک تصمیم جلسه‌ای نوشته می‌شود.
          </p>
        </div>

        <section className="u-container">
          <div className="jlist">
            {journal.map((j) =>
              j.slug ? (
                <Link
                  className="jrow"
                  key={j.num}
                  href={`/rokh-studio/journal/${j.slug}/`}
                  aria-label={`خواندن متن کامل: ${j.title}`}
                >
                  <span className="jn">{j.num}</span>
                  <span>
                    <span className="jtitle">{j.title}</span>
                    <span className="jexcerpt">{j.excerpt}</span>
                  </span>
                  <span className="jdate">
                    {j.date}
                    <br />
                    {j.length} — متن کامل
                  </span>
                </Link>
              ) : (
                <div className="jrow" key={j.num}>
                  <span className="jn">{j.num}</span>
                  <span>
                    <span className="jtitle">{j.title}</span>
                    <span className="jexcerpt">{j.excerpt}</span>
                  </span>
                  <span className="jdate">
                    {j.date}
                    <br />
                    {j.length}
                  </span>
                </div>
              ),
            )}
          </div>
          <p className="mono" style={{ marginTop: 14 }}>
            یادداشت‌های بدون پیوند فعلاً فقط خلاصه دارند؛ متن کامل آن‌ها بعد از بازبینی جلسه‌ای
            منتشر می‌شود.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
