import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { pageMetaMap } from "@/sites/mehr-namak/content";
import { BranchTabs, SiteFooter, SiteNav } from "@/sites/mehr-namak/components";

export const metadata: Metadata = pageMeta({
  site: "مِهر و نمک",
  ...pageMetaMap.branches,
  lang: "fa",
});

export default function BranchesPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(36px, 6vw, 72px) 0 clamp(20px, 3vw, 36px)" }}>
          <h1>دو شعبه، یک آشپزخانه</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            سرچشمه خانهٔ اصلی است؛ ونک برای صبحانه و عصرها. نشانِ باز بودن هر شعبه از ساعت دستگاه شما خوانده می‌شود.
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
