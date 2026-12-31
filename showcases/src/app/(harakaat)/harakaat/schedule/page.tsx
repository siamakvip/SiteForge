import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { DaySchedule, SiteFooter, SiteNav } from "@/sites/harakaat/components";

export const metadata: Metadata = pageMeta({
  site: "استودیو حرکت",
  title: "برنامهٔ هفتگی — ۴۵ دقیقه، بدون حاشیه",
  description:
    "برنامهٔ هفتگی استودیو حرکت؛ هفت روز در هفته از ۶:۳۰ تا ۲۱:۰۰، رزرو آنلاین اسلات با ظرفیت حداکثر ۱۲ نفر.",
  lang: "fa",
});

export default function SchedulePage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container no-line">
          <h1>برنامهٔ هفتگی</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            هفت روز در هفته، از ۶:۳۰ صبح تا ۲۱:۰۰. ظرفیت هر اسلات ۱۲ نفر است؛ رزرو تا دو ساعت
            قبل از شروع و لغو تا یک ساعت قبل، بدون کسر از عضویت.
          </p>
        </section>

        <section className="u-container no-line">
          <DaySchedule />
        </section>

        <section className="u-container">
          <p className="tbl-note">
            ساعت‌ها به وقت تهران است؛ در تعطیلات رسمی، تغییرات برنامه در همین صفحه اعلام می‌شود.
            اگر اسلتی تکمیل شده، می‌توانید نام‌نویسی جایگزین را با مربی همان شیفت هماهنگ کنید.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
