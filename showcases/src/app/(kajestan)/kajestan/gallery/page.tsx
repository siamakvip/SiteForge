import type { Metadata } from "next";
import { pageMetaMap } from "@/sites/kajestan/content";
import { GalleryExplorer, SiteFooter, SiteNav } from "@/sites/kajestan/components";

export const metadata: Metadata = pageMetaMap.gallery;

export default function GalleryPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container" style={{ paddingTop: "clamp(28px, 5vw, 56px)" }}>
          <p className="kicker">عکس‌ها از جادهٔ جنگلی تا سفرهٔ صبحانه</p>
          <h1>گالری</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            عکس‌ها را با دسته فیلتر کنید؛ برای دیدن بزرگ‌تر، روی هر تصویر بزنید. جهت‌نما با کلید
            جهتی هم کار می‌کند.
          </p>
        </section>
        <section className="u-container">
          <GalleryExplorer />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
