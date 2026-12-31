import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { toFa } from "@/lib/fa";
import { work } from "@/sites/rokh-studio/content";
import { SiteFooter, SiteNav, WorkTable } from "@/sites/rokh-studio/components";

export const metadata: Metadata = pageMeta({
  site: "استودیو رُخ",
  title: "فهرست کاری",
  description: "ایندکس کامل پروژه‌های استودیو رُخ: هویت، محصول دیجیتال و وب — با شماره، حوزه و سال.",
  lang: "fa",
});

export default function RokhWorkPage() {
  return (
    <>
      <SiteNav />
      <main id="rokh-main">
        <div className="u-container pagehead">
          <span className="idx">۰۱ — فهرست کاری</span>
          <h1>همهٔ پروژه‌ها، شماره‌خورده.</h1>
          <p className="lead">
            {toFa(work.length)} پروژهٔ تحویل‌شده یا در دست کار، با شماره، حوزه و سال. با نگه‌داشتن
            نشانگر روی هر ردیف، کاور پروژه کنار نشانگر می‌ماند؛ با کیبورد، بندانگشتی داخل ردیف دیده
            می‌شود. کلیک روی ردیف، خلاصهٔ پروژه را باز می‌کند.
          </p>
        </div>
        <section className="u-container">
          <WorkTable rows={work} filterable />
          <p className="mono" style={{ marginTop: 14 }}>
            کاورها صحنه‌های تخت‌نور استودیو هستند؛ جزئیات دامنهٔ کار هر پروژه در پنجرهٔ خلاصه آمده
            است.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
