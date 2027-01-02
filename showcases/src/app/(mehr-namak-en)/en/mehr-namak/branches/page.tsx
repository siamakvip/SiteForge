import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { brand, pageMetaMap } from "@/sites/mehr-namak/content.en";
import { BranchTabs, SiteFooter, SiteNav } from "@/sites/mehr-namak/components.en";

export const metadata: Metadata = pageMeta({
  site: brand.short,
  ...pageMetaMap.branches,
  lang: "en",
});

export default function BranchesPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(36px, 6vw, 72px) 0 clamp(20px, 3vw, 36px)" }}>
          <h1>Two branches, one kitchen</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Sarcheshmeh is the original house; Vanak is for breakfast and easy afternoons. The open/closed badge on each
            branch is read from your device's clock.
          </p>
        </div>
        <section className="u-container" style={{ borderTop: "none", paddingBottom: "clamp(48px, 8vw, 96px)" }}>
          <BranchTabs />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
