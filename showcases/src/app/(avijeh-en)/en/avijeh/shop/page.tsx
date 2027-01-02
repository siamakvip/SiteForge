import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { brand, pageMetaMap } from "@/sites/avijeh/content.en";
import { SiteNav, SiteFooter, ShopIndex } from "@/sites/avijeh/components.en";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  ...pageMetaMap.shop,
  lang: "en",
  ogImage: "/img/avijeh/look-palta.webp",
});

export default function ShopPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container shop-head">
          <h1>The Autumn 2025 Shop</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Twelve designs, 120 pieces of each; the filters work on the list below and the count updates as you click.
          </p>
        </div>
        <ShopIndex />
      </main>
      <SiteFooter />
    </>
  );
}
