import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { brand, pageMetaMap } from "@/sites/avijeh/content.en";
import { SiteNav, SiteFooter, CheckoutFlow } from "@/sites/avijeh/components.en";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  ...pageMetaMap.checkout,
  lang: "en",
});

export default function CheckoutPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>Checkout</h1>
          <p className="lead" style={{ marginTop: 10 }}>
            Three short steps: details, shipping, demo payment. Your order summary stays beside you throughout.
          </p>
        </div>
        <CheckoutFlow />
      </main>
      <SiteFooter />
    </>
  );
}
