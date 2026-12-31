import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { brand, pageMetaMap } from "@/sites/avijeh/content";
import { SiteNav, SiteFooter, ShopIndex } from "@/sites/avijeh/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  ...pageMetaMap.shop,
  lang: "fa",
  ogImage: "/img/avijeh/look-palta.webp",
});

export default function ShopPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container shop-head">
          <h1>فروشگاه پاییز ۱۴۰۴</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            دوازده طرح، هر طرح ۱۲۰ عدد؛ فیلترها روی همین فهرست کار می‌کنند و شمارش همان لحظه به‌روز می‌شود.
          </p>
        </div>
        <ShopIndex />
      </main>
      <SiteFooter />
    </>
  );
}
