import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { toFa } from "@/lib/fa";
import { phases } from "@/sites/rokh-studio/content";
import { SiteFooter, SiteNav } from "@/sites/rokh-studio/components";

export const metadata: Metadata = pageMeta({
  site: "استودیو رُخ",
  title: "خدمات",
  description: "سه فاز کاری استودیو رُخ با خروجی دقیق، مدت و بازهٔ قیمت هر فاز.",
  lang: "fa",
});

export default function RokhServicesPage() {
  return (
    <>
      <SiteNav />
      <main id="rokh-main">
        <div className="u-container pagehead">
          <span className="idx">۰۳ — خدمات</span>
          <h1>سه فاز، با خروجی و بازهٔ قیمت مشخص.</h1>
          <p className="lead">
            کار ما {toFa(phases.length)} فاز دارد؛ هر فاز خروجی مکتوب، مدت و بازهٔ قیمت خودش را
            دارد. قیمت‌ها بازهٔ ۱۴۰۴ است و پیش از جلسهٔ دوم در قرارداد ثبت می‌شود.
          </p>
        </div>

        <section className="u-container">
          <div className="phases">
            {phases.map((p) => (
              <div className="phase" key={p.num}>
                <span className="phase-num">{p.num}</span>
                <div>
                  <h3>{p.title}</h3>
                  <div className="phase-meta">
                    <span>مدت: {p.duration}</span>
                    <span>بازهٔ قیمت: {p.price}</span>
                  </div>
                  <p style={{ color: "var(--muted)" }}>{p.intro}</p>
                  <ul className="dlist">
                    {p.deliverables.map((d, i) => (
                      <li key={d}>
                        <span className="dn">{toFa(i + 1)}</span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <span className="idx">۰۴</span>
            <h2>چند نکتهٔ اجرایی</h2>
          </div>
          <p style={{ marginBottom: 14 }}>
            فاز ۲ بدون فاز ۱ اجرا نمی‌شود؛ هویت بدون استراتژی، مجموعه‌ای از سلیقه‌ها می‌شود نه
            سیستم. فاز ۳ را مشتریانی می‌گیرند که هویت آماده دارند و می‌خواهند سایت یا محصول روی
            همان سیستم ساخته شود.
          </p>
          <p style={{ marginBottom: 22 }}>
            هر فاز با یک جلسهٔ ارائهٔ ۵۰ دقیقه‌ای بسته می‌شود؛ صورت‌جلسهٔ همان جلسه، سند پذیرش خروجی
            است.
          </p>
          <Link href="/rokh-studio/contact/" className="btn btn-solid">
            درخواست پیشنهاد
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
