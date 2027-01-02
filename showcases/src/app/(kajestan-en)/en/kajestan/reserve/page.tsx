import type { Metadata } from "next";
import { pageMetaMap } from "@/sites/kajestan/content.en";
import { ReserveFlow, SiteFooter, SiteNav } from "@/sites/kajestan/components.en";

export const metadata: Metadata = pageMetaMap.reserve;

export default function ReservePage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container" style={{ paddingTop: "clamp(28px, 5vw, 56px)" }}>
          <p className="kicker">Three steps to a reservation code</p>
          <h1>Reserve a room</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Choose your room, give us your check-in and check-out dates, and fill in your details;
            nights and the total, seasonal rate included, are calculated right here.
          </p>
        </section>
        <section className="u-container">
          <ReserveFlow />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
