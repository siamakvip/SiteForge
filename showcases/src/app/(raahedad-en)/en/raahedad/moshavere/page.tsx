import type { Metadata } from "next";
import { pageMetaMap, tarife, tarifeNote } from "@/sites/raahedad/content.en";
import {
  MoshavereForm,
  SiteFooter,
  SiteNav,
  TarifeNote,
} from "@/sites/raahedad/components.en";

export const metadata: Metadata = pageMetaMap.moshavere;

export default function MoshaverePage() {
  return (
    <>
      <SiteNav />
      <main id="rd-main">
        <div className="u-container page-head">
          <p className="kicker">
            <b>The first meeting</b>
            <span>With a written estimate of your case-package cost</span>
          </p>
          <h1>Book the First Meeting</h1>
          <p className="lead">
            The first meeting is where your account is heard and the route — with its cost and its
            timeline — is handed to you in writing. Fill in this form to book; we call within one
            business day to confirm the appointment.
          </p>
        </div>

        <section style={{ borderTop: 0, paddingTop: "clamp(24px,4vw,44px)" }}>
          <div className="u-container mosh-grid">
            <div>
              <figure style={{ margin: "0 0 24px" }}>
                <img
                  src="/img/raahedad/meeting.webp"
                  alt="The institute's meeting table with several chairs and opened documents"
                  width={900}
                  height={675}
                  loading="lazy"
                />
                <figcaption
                  style={{
                    borderTop: "1px solid var(--line)",
                    marginTop: 10,
                    paddingTop: 8,
                    fontSize: 12.5,
                    color: "var(--muted)",
                  }}
                >
                  The institute's meeting room, Karim Khan Zand
                </figcaption>
              </figure>

              <div className="sec-head" style={{ marginBottom: 18 }}>
                <span className="sec-index">01</span>
                <h2>Fees for meetings and services</h2>
              </div>
              <div className="table-wrap">
                <table>
                  <caption className="u-visually-hidden">Fee table for the institute's meetings and services</caption>
                  <thead>
                    <tr>
                      <th scope="col">Service</th>
                      <th scope="col">Duration</th>
                      <th scope="col">Fee</th>
                      <th scope="col">Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tarife.map((t) => (
                      <tr key={t.service}>
                        <td>{t.service}</td>
                        <td>{t.dur}</td>
                        <td>{t.price}</td>
                        <td style={{ color: "var(--muted)", fontSize: 13.5 }}>{t.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <TarifeNote />
            </div>

            <MoshavereForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
