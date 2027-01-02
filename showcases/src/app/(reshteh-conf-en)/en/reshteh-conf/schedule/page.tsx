import type { Metadata } from "next";
import Link from "next/link";
import { days, halls, pageMetaMap, sessions } from "@/sites/reshteh-conf/content.en";
import { ScheduleBoard, SiteFooter, SiteNav } from "@/sites/reshteh-conf/components.en";

export const metadata: Metadata = pageMetaMap.schedule;

export default function SchedulePage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 8px" }}>
          <span className="sec-label">{`A three-day program — ${sessions.length} sessions in 3 halls`}</span>
          <h1>Session calendar</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Three parallel days across three halls; times are given in Tehran local time. Open any
            row for the details of a session — abstract, hall, level and speaker.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none", paddingTop: 28 }}>
          <ScheduleBoard />
        </section>

        <section className="u-container sec-tight" style={{ borderTop: "none" }}>
          <div className="sec-head">
            <h2>Host halls</h2>
            <Link href="/en/reshteh-conf/mahal/" className="sec-link">
              Map and access
            </Link>
          </div>
          <table className="hall-table">
            <tbody>
              {halls.map((h) => (
                <tr key={h.id}>
                  <td>
                    <strong style={{ fontWeight: 600 }}>{h.name}</strong>
                    <span style={{ display: "block", color: "var(--muted)", fontSize: 13 }}>{h.cap}</span>
                  </td>
                  <td>{h.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="cta-band" style={{ borderBottom: "none" }}>
          <div className="u-container">
            <h2>Follow the program with the right ticket</h2>
            <p className="lead">
              Sessions in Reshteh Hall are recorded; Baft Hall workshops are in-person only and
              seats are limited.
            </p>
            <div className="hero-cta">
              <Link href="/en/reshteh-conf/ticket/" className="btn btn-accent">
                Buy a ticket
              </Link>
            </div>
            <p style={{ marginTop: 14, color: "var(--muted)", fontSize: 13.5 }}>
              {days.map((d) => `${d.label}: ${d.date}`).join(" · ")}
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
