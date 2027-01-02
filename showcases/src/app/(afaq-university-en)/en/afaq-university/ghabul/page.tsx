import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { admissionDates, admissionSteps, ghabulNote, pageMetaMap } from "@/sites/afaq-university/content.en";
import { AdmissionsChecklist, SiteFooter, SiteNav } from "@/sites/afaq-university/components.en";

export const metadata: Metadata = pageMeta({
  site: "Afaq University",
  ...pageMetaMap.ghabul,
  lang: "en",
});

export default function GhabulPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>Undergraduate Admissions 2025</h1>
          <p className="lead">
            Admission to Afaq University runs through five defined steps; no step changes without
            notice, and every date is announced here and in the prospectus.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="sec-head">
            <div>
              <h2>The five admission steps</h2>
              <p>From reading the prospectus to selecting first-term courses.</p>
            </div>
          </div>
          <div>
            {admissionSteps.map((s, i) => (
              <Reveal key={s.num} delay={i * 40}>
                <div className="step">
                  <span className="step-num">{s.num}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <div>
              <h2>Applicant checklist</h2>
              <p>
                Tick each step as you complete it; your state is saved in this browser, so you can
                pick up where you left off next time.
              </p>
            </div>
          </div>
          <AdmissionsChecklist />
        </section>

        <section className="u-container">
          <div className="sec-head">
            <div>
              <h2>Admission dates for {admissionDates.year}</h2>
              <p>These dates are final; any change will be announced by official notice only.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="dates-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Date</th>
                  <th>Place and notes</th>
                </tr>
              </thead>
              <tbody>
                {admissionDates.rows.map(([event, date, note]) => (
                  <tr key={event}>
                    <td>{event}</td>
                    <td>{date}</td>
                    <td>{note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="band">
          <div className="u-container band-grid">
            <div>
              <h2>{ghabulNote.title}</h2>
              <p style={{ color: "var(--muted)", marginTop: 12 }}>{ghabulNote.text}</p>
              <div className="hero-actions">
                <Link href="/en/afaq-university/contact/" className="btn btn-solid">
                  Ask the admissions office
                </Link>
                <Link href="/en/afaq-university/faculties/" className="btn btn-line">
                  Browse the programs
                </Link>
              </div>
            </div>
            <figure className="figure">
              <img
                src="/img/afaq/hero-campus.webp"
                alt="Afaq University's main building, home of the admissions office"
                width={1344}
                height={768}
                loading="lazy"
              />
              <figcaption>Admissions office, 2nd floor of the main building — open for in-person visits Saturday to Thursday</figcaption>
            </figure>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
