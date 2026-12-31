import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { brand, pageMetaMap } from "@/sites/mehr-namak/content";
import { MenuBoard, SiteFooter, SiteNav } from "@/sites/mehr-namak/components";

export const metadata: Metadata = pageMeta({
  site: "مِهر و نمک",
  ...pageMetaMap.menu,
  lang: "fa",
});

export default function MenuPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(36px, 6vw, 72px) 0 10px" }}>
          <h1>منو</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            منو کوتاه است چون هر هفته از دفترچه دوباره چاپش می‌کنیم؛ چهار دسته و ۱۸ غذا، و یک غذای شنبه که جداگانه اعلام می‌شود.
          </p>
        </div>
        <section className="u-container" style={{ borderTop: "none", paddingTop: "clamp(18px, 3vw, 32px)" }}>
          <MenuBoard />
        </section>
        <section className="u-container" style={{ paddingBottom: "clamp(48px, 8vw, 96px)" }}>
          <div className="cta-strip">
            <div>
              <h2>میز برای همین امشب</h2>
              <p>اگر منو را بستید، روز و ساعت را هم ببندید؛ کد رزرو همان‌جا صادر می‌شود.</p>
            </div>
            <Link href="/mehr-namak/reserve/" className="btn btn-solid">
              رزرو میز
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
