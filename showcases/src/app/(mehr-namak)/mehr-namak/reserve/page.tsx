import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { pageMetaMap } from "@/sites/mehr-namak/content";
import { ReserveBox, SiteFooter, SiteNav } from "@/sites/mehr-namak/components";

export const metadata: Metadata = pageMeta({
  site: "مِهر و نمک",
  ...pageMetaMap.reserve,
  lang: "fa",
});

export default function ReservePage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(36px, 6vw, 72px) 0 clamp(20px, 3vw, 36px)" }}>
          <h1>رزرو میز</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            روز و ساعت را انتخاب کنید؛ کد رزرو همان‌جا صادر می‌شود. بعضی ساعت‌ها پر شده‌اند و قابل انتخاب نیستند.
            برای جمع‌های بیشتر از ۸ نفر، تماس تلفنی سریع‌تر است.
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
