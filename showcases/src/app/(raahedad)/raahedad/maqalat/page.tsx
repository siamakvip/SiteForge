import type { Metadata } from "next";
import { toFa } from "@/lib/fa";
import { maqalat, pageMetaMap } from "@/sites/raahedad/content";
import { MaqalatIndex, SiteFooter, SiteNav } from "@/sites/raahedad/components";

export const metadata: Metadata = pageMetaMap.maqalat;

export default function MaqalatPage() {
  return (
    <>
      <SiteNav />
      <main id="rd-main">
        <div className="u-container page-head">
          <p className="kicker">
            <b>{toFa(maqalat.length)} یادداشت</b>
            <span>نوشته‌شده بر پایهٔ پرونده‌های واقعی، بی‌نام‌شده</span>
          </p>
          <h1>یادداشت‌های حقوقی</h1>
          <p className="lead">
            یادداشت‌های کوتاه و کاربردی از پرونده‌های مؤسسه؛ بدون وعده و بدون تعارف. یادداشت
            جای مشاوره را نمی‌گیرد، اما پیش از جلسه زمینه را روشن می‌کند.
          </p>
        </div>

        <section style={{ borderTop: 0, paddingTop: "clamp(24px,4vw,44px)" }}>
          <div className="u-container">
            <MaqalatIndex />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
