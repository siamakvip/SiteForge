import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { PlanCompare, SiteFooter, SiteNav } from "@/sites/harakaat/components";

export const metadata: Metadata = pageMeta({
  site: "استودیو حرکت",
  title: "پلن‌های عضویت",
  description:
    "مقایسهٔ سه پلن ماهانهٔ استودیو حرکت؛ چهار جلسه، هشت جلسه و نامحدود، با رزرو آنلاین اسلات.",
  lang: "fa",
});

export default function PlansPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container no-line">
          <h1>پلن‌های عضویت</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            سه پلن ماهانه؛ همه شامل رزرو آنلاین اسلات. در پلن هشت جلسه و نامحدود، ماه اول با
            جلسهٔ ارزیابی و تحلیل حرکت شروع می‌شود.
          </p>
        </section>

        <section className="u-container no-line">
          <PlanCompare />
        </section>

        <section className="cta-band">
          <div className="u-container">
            <h2>اول تمرین کنید، بعد پلن انتخاب کنید</h2>
            <p className="lead" style={{ marginTop: 10 }}>
              جلسهٔ آزمایشی رایگان را قبل از خرید هر پلنی تمرین کنید؛ با دیدِ سطح خودتان و لحن
              کلاس، انتخاب دقیق‌تر می‌شود.
            </p>
            <div className="hero-cta">
              <a href="/harakaat/contact/" className="btn btn-solid">
                ثبت جلسهٔ آزمایشی
              </a>
              <a href="/harakaat/schedule/" className="btn btn-line">
                دیدن برنامهٔ هفتگی
              </a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
