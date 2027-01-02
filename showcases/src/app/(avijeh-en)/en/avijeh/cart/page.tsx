import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { brand, pageMetaMap } from "@/sites/avijeh/content.en";
import { SiteNav, SiteFooter, CartPageView } from "@/sites/avijeh/components.en";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  ...pageMetaMap.cart,
  lang: "en",
});

export default function CartPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>Shopping Bag</h1>
          <p className="lead" style={{ marginTop: 10 }}>
            Adjust the quantities here; the discount code and the final amount are worked out on this page too.
          </p>
        </div>
        <CartPageView />
      </main>
      <SiteFooter />
    </>
  );
}
