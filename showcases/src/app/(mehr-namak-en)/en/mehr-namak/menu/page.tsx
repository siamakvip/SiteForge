import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { brand, pageMetaMap } from "@/sites/mehr-namak/content.en";
import { MenuBoard, SiteFooter, SiteNav } from "@/sites/mehr-namak/components.en";

export const metadata: Metadata = pageMeta({
  site: brand.short,
  ...pageMetaMap.menu,
  lang: "en",
});

export default function MenuPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(36px, 6vw, 72px) 0 10px" }}>
          <h1>Menu</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            The menu is short because we reprint it from the notebook every week; four categories and eighteen dishes,
            plus one Saturday dish announced on its own.
          </p>
        </div>
        <section className="u-container" style={{ borderTop: "none", paddingTop: "clamp(18px, 3vw, 32px)" }}>
          <MenuBoard />
        </section>
        <section className="u-container" style={{ paddingBottom: "clamp(48px, 8vw, 96px)" }}>
          <div className="cta-strip">
            <div>
              <h2>A table for tonight</h2>
              <p>Once the menu is settled, settle the day and the hour too; your reservation code is issued right there.</p>
            </div>
            <Link href="/en/mehr-namak/reserve/" className="btn btn-solid">
              Book a table
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
