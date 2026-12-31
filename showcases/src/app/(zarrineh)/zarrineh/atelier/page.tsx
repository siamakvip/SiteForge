import type { Metadata } from "next";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { atelierImages, atelierSteps, designForm } from "@/sites/zarrineh/content";
import { DesignOrderForm, SiteFooter, SiteNav } from "@/sites/zarrineh/components";

export const metadata: Metadata = pageMeta({
  site: "زرینه",
  title: "آتلیه و سفارش طراحی",
  description: "فرآیند ساخت سفارشی در کارگاه زرینه: اسکیس، CAD، موم، ریخته‌گری و حک سری‌نمبر.",
  lang: "fa",
  ogImage: "/img/zarrineh/cad-sketch.webp",
});

export default function AtelierPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <h1>آتلیه</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            از نقشهٔ دستی شما تا قطعهٔ سری‌نمبرخورده، در چهار مرحله. بیشترین وقت را مرحلهٔ اول
            می‌گیرد؛ آن‌جا که هنوز چیزی ساخته نشده.
          </p>
        </div>

        {/* فرآیند CAD → موم → طلا */}
        <section style={{ borderTop: "none" }}>
          <div className="u-container">
            <div className="sec-head">
              <h2>فرآیند ساخت سفارشی</h2>
              <p>هر سفارش قالب مخصوص خودش را دارد؛ هیچ قطعه‌ای از قالب دیگری دوباره ریخته نمی‌شود.</p>
            </div>
            {atelierSteps.map((s, i) => (
              <Reveal key={s.num} delay={i * 40}>
                <div className="astep">
                  <span className="anum">{s.num}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                    {s.num === "۰۲" ? (
                      <figure className="afigure">
                        <img src={atelierImages.cad.src} alt={atelierImages.cad.alt} loading="lazy" width={900} height={675} />
                        <figcaption>مدل سه‌بعدی یک رینگ سفارشی، پیش از چاپ موم</figcaption>
                      </figure>
                    ) : null}
                    {s.num === "۰۴" ? (
                      <figure className="afigure">
                        <img src={atelierImages.workshop.src} alt={atelierImages.workshop.alt} loading="lazy" width={900} height={675} />
                        <figcaption>میز پرداخت؛ آخرین بازبینی پیش از حک سری‌نمبر</figcaption>
                      </figure>
                    ) : null}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* فرم سفارش طراحی */}
        <section>
          <div className="u-container two-col">
            <div>
              <h2>سفارش طراحی</h2>
              <p style={{ color: "var(--muted)", marginTop: 12 }}>
                فرم را پر کنید؛ برای جلسهٔ اسکیس وقت می‌گیریم. اگر عکسی از طرح موردعلاقه یا اندازهٔ
                انگشتی که می‌پسندید دارید، جلسه بیاورید؛ کاغذ و مداد با ما.
              </p>
              <p style={{ color: "var(--muted)", marginTop: 10 }}>{designForm.note}</p>
              <p style={{ color: "var(--muted)", marginTop: 10 }}>
                برای سفارش‌های مناسبت‌های ازدواج، سه هفته پیش از تاریخ مراسم ثبت کنید؛ مدل CAD و
                بازبینی، وقت می‌برد.
              </p>
            </div>
            <DesignOrderForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
