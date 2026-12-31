import type { Metadata } from "next";
import Link from "next/link";
import { guideSteps, pageMetaMap } from "@/sites/taskban/content";
import { CtaBand, DocsGrid, SiteFooter, SiteNav } from "@/sites/taskban/components";

export const metadata: Metadata = pageMetaMap.rahnama;

export default function GuidePage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>راهنمای شروع</h1>
          <p className="lead">
            از صفر تا بورد پر از کار، چهار قدم بیشتر نیست؛ مجموعاً حدود چهار دقیقه. بعد از آن،
            مستندات کوتاه برای جزئیات همان‌جاست.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: 0, paddingTop: 12 }}>
          {guideSteps.map((s) => (
            <div className="gstep" key={s.num}>
              <span className="num">{s.num}</span>
              <div>
                <h2>{s.title}</h2>
                <p>{s.text}</p>
                <p className="ghint">{s.hint}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>مستندات کوتاه</h2>
            <p>
              چهار موضوعی که بیشترین پرسش را دارند؛ بقیهٔ راهنما داخل خود محصول، کنار هر امکان
              نوشته شده است.
            </p>
          </div>
          <DocsGrid />
          <p style={{ marginTop: 26, color: "var(--muted)", fontSize: 15 }}>
            اگر سؤالی در این‌ها نبود، از صفحهٔ <Link href="/taskban/contact/" style={{ color: "var(--accent-deep)" }}>تماس</Link> بپرسید؛ معمولاً تا یک روز کاری پاسخ می‌دهیم.
          </p>
        </section>

        <CtaBand />
      </main>
      <SiteFooter />
    </>
  );
}
