import type { Metadata } from "next";
import { includedAll, pageMetaMap } from "@/sites/taskban/content";
import {
  CtaBand,
  FeatureTabsPanel,
  IncludedList,
  SiteFooter,
  SiteNav,
} from "@/sites/taskban/components";

export const metadata: Metadata = pageMetaMap.features;

export default function FeaturesPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>امکانات تسک‌بان</h1>
          <p className="lead">
            امکانات در سه گروه کنار هم نشسته‌اند؛ هر گروه با نمونهٔ واقعی محیط محصول. هیچ‌کدام برای
            نمایش اضافه نشده‌اند — همه در روز اول کار به کار می‌آیند.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: 0, paddingTop: 12 }}>
          <FeatureTabsPanel />
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>در همهٔ پلن‌ها</h2>
            <p>چهار چیز که مبنای امنیت و کار روزانه است و به هیچ پلنی وابسته نیست.</p>
          </div>
          <IncludedList items={includedAll} />
        </section>

        <CtaBand />
      </main>
      <SiteFooter />
    </>
  );
}
