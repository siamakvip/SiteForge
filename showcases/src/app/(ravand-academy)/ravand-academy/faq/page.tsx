import type { Metadata } from "next";
import { toFa } from "@/lib/fa";
import { pageMeta } from "@/lib/seo";
import { faqs, pageMetaMap } from "@/sites/ravand-academy/content";
import { FaqSearch, SiteFooter, SiteNav } from "@/sites/ravand-academy/components";

export const metadata: Metadata = pageMeta({
  site: "آکادمی رَوَند",
  ...pageMetaMap.faq,
  lang: "fa",
});

export default function FaqPage() {
  return (
    <>
      <SiteNav />
      <main>
        <header className="u-container page-head">
          <p className="kicker">
            پاسخ صریح به <b>{toFa(faqs.length)}</b> پرسش
          </p>
          <h1>پرسش‌های پرتکرار</h1>
          <p className="lead">
            دربارهٔ هزینه، قسط، بازخورد و بازگشت وجه، همان‌طور که به یک شاگرد می‌گفتیم اینجا
            نوشته‌ایم. اگر پاسخ‌تان پیدا نشد، در صفحهٔ مشاورهٔ مسیر بپرسید.
          </p>
        </header>

        <section style={{ paddingBottom: "clamp(40px, 7vw, 84px)" }}>
          <div className="u-container">
            <FaqSearch />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
