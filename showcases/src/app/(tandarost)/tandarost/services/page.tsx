import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { brand, specialties } from "@/sites/tandarost/content";
import { ServicesTabs, SiteFooter, SiteNav } from "@/sites/tandarost/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: "خدمات و تخصص‌ها",
  description:
    "پنج تخصص کلینیک تندرست: داخلی، پوست و مو، تغذیه، روان‌شناسی و آزمایشگاه؛ با هزینهٔ هر خدمت و لینک نوبت.",
  lang: "fa",
});

export default function ServicesPage() {
  return (
    <>
      <SiteNav />
      <main id="tnd-main">
        <section className="u-container" style={{ paddingBottom: 0 }}>
          <div className="sec-head">
            <span className="kicker">خدمات</span>
            <h1>پنج تخصص، یک پرونده</h1>
            <p className="lead" style={{ marginTop: 12 }}>
              برای هر خدمت، هزینه و محدودهٔ کار از قبل روشن است. اگر بین بخش‌ها مردد هستید، از
              پذیرش بپرسید؛ اگر لازم باشد شما را به بخش درست می‌رسانیم و اگر لازم نباشد، همین را
              می‌گوییم.
            </p>
          </div>
          <ServicesTabs />
        </section>

        <section className="u-container">
          <div className="info-note">
            هر خدمتی که قیمت ثابت دارد در همین صفحه قیمتش نوشته شده؛ خدماتی که بسته به ناحیه یا
            فهرست آزمایش تغییر می‌کنند، پیش از شروع در پذیرش مکتوب اعلام می‌شوند. تعرفه‌های کامل
            در <Link href="/tandarost/faq-tarife/">صفحهٔ پرسش‌ها و تعرفه</Link> آمده است.
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
