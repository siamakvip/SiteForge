import type { Metadata } from "next";
import { DaySchedule, SiteFooter, SiteNav } from "@/sites/harakaat/components.en";
import { pageMetaMap } from "@/sites/harakaat/content.en";

export const metadata: Metadata = pageMetaMap.schedule;

export default function SchedulePage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container no-line">
          <h1>Weekly schedule</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Seven days a week, from 6:30 in the morning to 21:00. Every slot holds 12 people; book
            up to two hours before the start and cancel up to one hour before, without losing a
            membership session.
          </p>
        </section>

        <section className="u-container no-line">
          <DaySchedule />
        </section>

        <section className="u-container">
          <p className="tbl-note">
            Times are Tehran local; on public holidays, any schedule changes are announced on this
            page. If a slot is full, you can arrange standby with the coach of that slot.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
