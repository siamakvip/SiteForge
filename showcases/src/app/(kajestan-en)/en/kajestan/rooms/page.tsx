import type { Metadata } from "next";
import { pageMetaMap, rooms, seasonNote } from "@/sites/kajestan/content.en";
import { RoomCards, SiteFooter, SiteNav } from "@/sites/kajestan/components.en";

export const metadata: Metadata = pageMetaMap.rooms;

export default function RoomsPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container" style={{ paddingTop: "clamp(28px, 5vw, 56px)" }}>
          <p className="kicker">Rates are per night in regular season, breakfast included</p>
          <h1>Rooms and suites</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Four rooms and suites, all with windows onto the pine forest, for two to four guests.
            Step inside the first two; all four can be booked.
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
