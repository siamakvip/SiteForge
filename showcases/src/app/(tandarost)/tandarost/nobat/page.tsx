import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { brand, contact } from "@/sites/tandarost/content";
import { NobatApp, SiteFooter, SiteNav } from "@/sites/tandarost/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: "گرفتن نوبت",
  description:
    "نوبت‌دهی سه‌قدمی کلینیک تندرست: تخصص، پزشک، روز و ساعت؛ با کد نوبت و امکان لغو تا ۲۴ ساعت قبل.",
  lang: "fa",
});

export default function NobatPage() {
  return (
    <>
      <SiteNav />
      <main id="tnd-main">
        <section className="u-container" style={{ paddingBottom: 0 }}>
          <div className="sec-head">
            <span className="kicker">نوبت‌دهی آنلاین</span>
            <h1>سه قدم تا نوبت</h1>
            <p className="lead" style={{ marginTop: 12 }}>
              تخصص را انتخاب کنید، پزشک همان بخش را ببینید و از تقویم دو هفتهٔ آینده، روز و ساعت
              بگیرید. هزینهٔ ویزیت هر پزشک پیش از انتخاب نوشته شده است.
            </p>
          </div>
        </section>

        <section className="u-container" style={{ paddingTop: 20 }}>
          <NobatApp />
        </section>

        <section className="u-container">
          <div className="info-note">
            لغو نوبت تا ۲۴ ساعت قبل، از بخش «نوبت‌های من» یا با تماس به {contact.phone} ممکن است.
            اگر دیرتر از آن لغو کنید، گرفتن نوبت همان هفته برای شما سخت می‌شود؛ چون ساعت بسته
            شده، فرصت بیمار دیگری بوده است.
          </div>
          <p className="tiny-note">
            ترجیح می‌دهید تلفنی نوبت بگیرید؟ پذیرش شنبه تا چهارشنبه از ۸ تا ۲۰ و پنجشنبه‌ها تا ۱۳
            پاسخ می‌دهد. صفحهٔ <Link href="/tandarost/faq-tarife/">پرسش‌ها و تعرفه</Link> هم
            پیش‌از-نوبت خواندنی است.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
