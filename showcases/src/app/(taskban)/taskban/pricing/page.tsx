import type { Metadata } from "next";
import { pageMetaMap } from "@/sites/taskban/content";
import { PricingPanel, SiteFooter, SiteNav } from "@/sites/taskban/components";

export const metadata: Metadata = pageMetaMap.pricing;

export default function PricingPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>قیمت‌ها</h1>
          <p className="lead">
            سه پلن، همه به تومان و با درگاه بانکی ایرانی. ماهانه بپردازید یا سالانه با دو ماه
            رایگان؛ هر وقت پلن را عوض کنید، تفاوت قیمت روزشمار محاسبه می‌شود.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: 0, paddingTop: 12 }}>
          <PricingPanel />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
