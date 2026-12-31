import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { priceFa, productBySlug } from "@/sites/zarrineh/content";
import { ProductGallery, ProductInquiry, SiteFooter, SiteNav } from "@/sites/zarrineh/components";

export const metadata: Metadata = pageMeta({
  site: "زرینه",
  title: "انگشتر آوا",
  description: "انگشتر طلای ۱۸ عیار با برلیان ۰٫۲۱ قیراط؛ سری‌نمبر ZR-۱۴۰۴-۰۲۱۷ و شناسنامهٔ ماتری.",
  lang: "fa",
  ogImage: "/img/zarrineh/ring-ava.webp",
});

const p = productBySlug("ring-ava");

const photos = [
  { src: "/img/zarrineh/ring-ava.webp", alt: "نمای کامل انگشتر آوا روی زمینهٔ تیره", caption: "نمای کامل — دستهٔ چهارگوش، پشت‌باز" },
  { src: "/img/zarrineh/hero-macro.webp", alt: "ماکروی نشاندن نگین برلیان در پایهٔ طلای آوا", caption: "ماکروی نشاندن دستی نگین" },
  { src: "/img/zarrineh/workshop.webp", alt: "میز پرداخت کارگاه زرینه در مرحلهٔ برق‌اندازی", caption: "میز پرداخت — مرحلهٔ برق‌اندازی" },
];

const story = [
  "آوا از یک اسکیس روی کاغذ شروع شد: دستهٔ چهارگوش، پشت‌باز، و نگینی که نه وسط دسته بلکه کمی رو به انگشتان بنشیند. مدل CAD در چهار جلسه با کارفرما بسته شد؛ موم چاپ و ریخته شد و سنگ با دست نشاند.",
  "وزن نهایی ۴٫۸۵ گرم شد؛ دو دهم گرم بیشتر از نقشهٔ اول، به‌خاطر پهن‌کردن پشت دسته. همین اختلاف در شناسنامهٔ ماتری ثبت شده است.",
];

export default function RingAvaPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container pd">
          <div className="pd-media">
            <ProductGallery photos={photos} />
          </div>
          <div className="pd-info">
            <p className="crumb">
              <Link href="/zarrineh/collections/" style={{ color: "var(--accent)" }}>
                کالکشن‌ها
              </Link>{" "}
              / انگشتر — سری مرواسی ۱۴۰۴
            </p>
            <h1>{p.name}</h1>
            <p className="pd-price">{priceFa(p.price)}</p>
            <p className="pd-blurb">{p.blurb}</p>
            <table className="spec-table" aria-label="شناسنامهٔ ماتری انگشتر آوا" style={{ marginTop: 22 }}>
              <tbody>
                <tr>
                  <td colSpan={2} className="spec-title">
                    شناسنامهٔ ماتری
                  </td>
                </tr>
                <tr>
                  <td>وزن</td>
                  <td>{p.weight}</td>
                </tr>
                <tr>
                  <td>عیار</td>
                  <td>{p.karat}</td>
                </tr>
                <tr>
                  <td>نگین</td>
                  <td>{p.stone}</td>
                </tr>
                <tr>
                  <td>سری‌نمبر</td>
                  <td dir="ltr">{p.serial}</td>
                </tr>
                <tr>
                  <td>روش ساخت</td>
                  <td>کار دست + مدل CAD</td>
                </tr>
                <tr>
                  <td>ضمانت</td>
                  <td>پنج سال بازرسی و پرداخت رایگان</td>
                </tr>
              </tbody>
            </table>
            <p className="pd-note">همراه قطعه، نسخهٔ چاپی شناسنامهٔ ماتری تحویل می‌شود.</p>
            <div className="pd-actions">
              <Link href="/zarrineh/collections/" className="btn btn-line">
                همهٔ کالکشن‌ها
              </Link>
              <Link href="/zarrineh/services/" className="btn btn-line">
                خدمات نگهداری
              </Link>
            </div>
          </div>
        </div>

        <section>
          <div className="u-container two-col">
            <div>
              <h2>استعلام قیمت روز</h2>
              <p style={{ color: "var(--muted)", marginTop: 12 }}>
                اگر همین طرح را با وزن یا عیاری دیگر می‌خواهید، وزن تقریبی و عیار را بنویسید؛ قیمت
                روز طلا ضربدر وزن، به‌اضافهٔ اجرت، برایتان حساب می‌شود و کارشناس تماس می‌گیرد.
              </p>
              <p style={{ color: "var(--muted)", marginTop: 10 }}>
                برای تغییر در طرح — مثلاً کمرکشی دسته یا نشاندن سنگ خانوادگی — از صفحهٔ{" "}
                <Link href="/zarrineh/atelier/" style={{ color: "var(--accent)" }}>
                  آتلیه
                </Link>{" "}
                سفارش طراحی ثبت کنید.
              </p>
            </div>
            <ProductInquiry productName={p.name} />
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <h2>داستان ساخت</h2>
            </div>
            {story.map((s, i) => (
              <p key={i} style={{ color: i === 0 ? "var(--ink)" : "var(--muted)", marginBottom: 12 }}>
                {s}
              </p>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
