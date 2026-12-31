import type { Metadata } from "next";
import { pageMetaMap, rooms, seasonNote } from "@/sites/kajestan/content";
import { RoomCards, SiteFooter, SiteNav } from "@/sites/kajestan/components";

export const metadata: Metadata = pageMetaMap.rooms;

export default function RoomsPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container" style={{ paddingTop: "clamp(28px, 5vw, 56px)" }}>
          <p className="kicker">نرخ‌ها برای شبِ فصل عادی، شامل صبحانه</p>
          <h1>اتاق‌ها و سوئیت</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            چهار اتاق و سوئیت، همه با پنجرهٔ رو به جنگل کاج؛ برای دو تا چهار نفر. دوتای اول را
            از نزدیک ببینید، هر چهار تا قابل رزروند.
          </p>
          <p style={{ marginTop: 10, fontSize: 13, color: "var(--muted-text)" }}>{seasonNote}</p>
        </section>
        <section className="u-container" style={{ paddingTop: 0 }}>
          <RoomCards list={rooms} />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
