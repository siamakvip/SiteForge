import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { brand, pageMetaMap } from "@/sites/avijeh/content";
import { SiteNav, SiteFooter, CartPageView } from "@/sites/avijeh/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  ...pageMetaMap.cart,
  lang: "fa",
});

export default function CartPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>سبد خرید</h1>
          <p className="lead" style={{ marginTop: 10 }}>
            تعداد را همین‌جا درست کنید؛ کد تخفیف و مبلغ نهایی هم در همین صفحه محاسبه می‌شود.
          </p>
        </div>
        <CartPageView />
      </main>
      <SiteFooter />
    </>
  );
}
