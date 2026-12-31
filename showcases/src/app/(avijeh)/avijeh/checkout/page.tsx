import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { brand, pageMetaMap } from "@/sites/avijeh/content";
import { SiteNav, SiteFooter, CheckoutFlow } from "@/sites/avijeh/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  ...pageMetaMap.checkout,
  lang: "fa",
});

export default function CheckoutPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>تسویه حساب</h1>
          <p className="lead" style={{ marginTop: 10 }}>
            سه مرحلهٔ کوتاه: اطلاعات، ارسال، پرداخت نمایشی. خلاصهٔ سفارش در کنار شما می‌ماند.
          </p>
        </div>
        <CheckoutFlow />
      </main>
      <SiteFooter />
    </>
  );
}
