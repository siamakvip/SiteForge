import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { brand, pageMetaMap } from "@/sites/mehr-namak/content.en";
import { ReserveBox, SiteFooter, SiteNav } from "@/sites/mehr-namak/components.en";

export const metadata: Metadata = pageMeta({
  site: brand.short,
  ...pageMetaMap.reserve,
  lang: "en",
});

export default function ReservePage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(36px, 6vw, 72px) 0 clamp(20px, 3vw, 36px)" }}>
          <h1>Book a Table</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Pick the day and the hour; your reservation code is issued right there. Some hours are already taken and
            can't be selected. For groups larger than eight, a phone call is faster.
          </p>
        </div>
        <section className="u-container" style={{ borderTop: "none", paddingBottom: "clamp(48px, 8vw, 96px)" }}>
          <ReserveBox />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
