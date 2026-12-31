import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { RiskNote, SiteFooter, SiteNav, SlowCalculator } from "@/sites/sarmaye-negar/components";
import { brand, calculator, pageMetaMap } from "@/sites/sarmaye-negar/content";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: pageMetaMap.mohasebe.title,
  description: pageMetaMap.mohasebe.description,
  lang: "fa",
});

export default function MohasebePage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 26px" }}>
          <h1>{brand.toolName}</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            {calculator.intro}
          </p>
        </div>

        <section className="no-line u-container" style={{ paddingBottom: 0 }}>
          <SlowCalculator />
        </section>

        <section className="u-container">
          <div className="duo">
            <div>
              <h2>از عدد به تصمیم</h2>
              <p style={{ marginTop: 12 }}>
                ماشین‌حساب فقط یک نرخ ثابت را مرکب می‌کند؛ بازار این‌طور رفتار نمی‌کند. اگر خروجی
                این صفحه پایهٔ یک تصمیم بزرگ شد، پیش از اجرا با یک مشاور دستمزدی آن را با سناریوهای
                افت و بازگشت بسنجید. جلسهٔ اول سرمایه‌نگار بدون هزینه است.
              </p>
              <div style={{ display: "flex", gap: 12, marginTop: 20, flexWrap: "wrap" }}>
                <Link href="/sarmaye-negar/contact/" className="btn btn-solid">
                  درخواست جلسهٔ اول
                </Link>
                <Link href="/sarmaye-negar/didgahha/" className="btn btn-line">
                  گزارش‌های تحلیلی
                </Link>
              </div>
            </div>
            <RiskNote />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
