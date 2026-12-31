import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { priceFa, productBySlug } from "@/sites/zarrineh/content";
import { ProductGallery, ProductInquiry, SiteFooter, SiteNav } from "@/sites/zarrineh/components";

export const metadata: Metadata = pageMeta({
  site: "زرینه",
  title: "گردن‌آویز قلاب‌باف شب",
  description: "گردن‌آویز طلای قلاب‌باف دستی با فیروزهٔ نیشابوری؛ سری‌نمبر ZR-۱۴۰۴-۰۲۲۴ و شناسنامهٔ ماتری.",
  lang: "fa",
  ogImage: "/img/zarrineh/gholabai.webp",
});

const p = productBySlug("gholabai-shab");

const photos = [
  { src: "/img/zarrineh/gholabai.webp", alt: "نمای کامل گردن‌آویز قلاب‌باف شب با آویز فیروزه", caption: "نمای کامل — بافت قلاب‌باف دستی" },
  { src: "/img/zarrineh/collection.webp", alt: "قلاب‌باف شب در کنار قطعه‌های کالکشن مرواسی", caption: "در ویترین، کنار قطعه‌های کالکشن" },
  { src: "/img/zarrineh/workshop.webp", alt: "میز کار کارگاه زرینه هنگام بافت زنجیر قلاب‌باف", caption: "میز کار — مرحلهٔ بافت" },
];

const story = [
  "قلاب‌باف، بافت زنجیر با سیم طلای ۰٫۳۵ میلی‌متری است؛ حلقه‌به‌حلقه با دست، بدون قالب. برای «شب» صدوچهل حلقه بافته شده و آویز فیروزهٔ نیشابوری در انتهای آن با یک قفل فنری جدا می‌شود.",
  "بافت دستی یعنی وزن قطعه تا آخرین حلقه پیش‌بینی دقیق نمی‌شود؛ وزنی که در شناسنامهٔ ماتری نوشته شده، پس از پرداخت نهایی وزن‌کشی شده است.",
];

export default function GholabaiShabPage() {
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
              / گردن‌آویز — سری مرواسی ۱۴۰۴
            </p>
            <h1>{p.name}</h1>
            <p className="pd-price">{priceFa(p.price)}</p>
            <p className="pd-blurb">{p.blurb}</p>
            <table className="spec-table" aria-label="شناسنامهٔ ماتری گردن‌آویز قلاب‌باف شب" style={{ marginTop: 22 }}>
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
                  <td>بافت قلاب‌باف دستی، صدوچهل حلقه</td>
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
                اگر همین طرح را با وزن یا عیاری دیگر می‌خواهید — یا قصد سفارش یک قلاب‌باف سفارشی با
                آویز دلخواه دارید — وزن تقریبی و عیار را بنویسید؛ کارشناس تماس می‌گیرد و قیمت روز را
                حساب می‌کند.
              </p>
              <p style={{ color: "var(--muted)", marginTop: 10 }}>
                سفارش یک قلاب‌باف از صفر، در صفحهٔ{" "}
                <Link href="/zarrineh/atelier/" style={{ color: "var(--accent)" }}>
                  آتلیه
                </Link>{" "}
                ثبت می‌شود.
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
