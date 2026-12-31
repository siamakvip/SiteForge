import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CollectionIndex, SiteFooter, SiteNav } from "@/sites/zarrineh/components";

export const metadata: Metadata = pageMeta({
  site: "زرینه",
  title: "کالکشن‌ها و فروشگاه",
  description: "انگشتر، گردن‌آویز، ساعت و سرویس عروس؛ هر قطعه با سری‌نمبر و شناسنامهٔ ماتری.",
  lang: "fa",
  ogImage: "/img/zarrineh/collection.webp",
});

export default function CollectionsPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <h1>کالکشن‌ها</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            در چهار دسته می‌چینیم؛ هر قطعه وزن، عیار و سری‌نمبر خودش را دارد. دستبند فقط به‌صورت
            سفارش در آتلیه ساخته می‌شود.
          </p>
        </div>
        <section style={{ borderTop: "none" }}>
          <div className="u-container">
            <CollectionIndex />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
