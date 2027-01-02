import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { faculties, pageMetaMap } from "@/sites/afaq-university/content.en";
import { FieldsAccordion, SiteFooter, SiteNav } from "@/sites/afaq-university/components.en";

export const metadata: Metadata = pageMeta({
  site: "Afaq University",
  ...pageMetaMap.honar,
  lang: "en",
});

export default function HonarPage() {
  const faculty = faculties.find((f) => f.id === "honar");
  if (!faculty) return null;

  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/en/afaq-university/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/en/afaq-university/faculties/">Faculties</Link>
            <span aria-hidden="true">/</span>
            <span>Arts</span>
          </nav>
          <div className="page-head fac-head">
            <span className="fnum">{faculty.num}</span>
            <div>
              <h1>{faculty.name}</h1>
              <p className="lead">{faculty.desc}</p>
            </div>
          </div>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="split">
            <figure className="figure">
              <img
                src={faculty.image.src}
                alt={faculty.image.alt}
                width={faculty.image.width}
                height={faculty.image.height}
              />
              <figcaption>The painting studio, east wing of campus — bright and open from 07:00 to 20:00.</figcaption>
            </figure>
            <div>
              <h2>Faculty profile</h2>
              <table className="spec-table" style={{ marginTop: 14 }}>
                <tbody>
                  {faculty.specs.map(([k, v]) => (
                    <tr key={k}>
                      <td>{k}</td>
                      <td>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 12 }}>
                {faculty.fields.length} active undergraduate programs; new entrants are selected by
                in-person interview and portfolio review.
              </p>
            </div>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <div>
              <h2>Undergraduate programs</h2>
              <p>Select a program to read its description.</p>
            </div>
          </div>
          <FieldsAccordion fields={faculty.fields} />
        </section>

        <section className="u-container">
          <div className="sec-head">
            <div>
              <h2>Studios and gallery</h2>
              <p>The Faculty of Arts' dedicated workspaces; print studio and darkroom with per-term registration.</p>
            </div>
          </div>
          <ul className="lab-list">
            {faculty.labs.map((l) => (
              <li key={l.name}>
                <b>{l.name}</b>
                <span>{l.desc}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="u-container">
          <Reveal>
            <p style={{ marginBottom: 18 }}>
              If you have a portfolio, bring it with you on the interview days in late June; the
              portfolio rules are detailed in the admissions prospectus.
            </p>
            <div className="hero-actions" style={{ marginTop: 0 }}>
              <Link href="/en/afaq-university/ghabul/" className="btn btn-solid">
                2025 admissions guide
              </Link>
              <Link href="/en/afaq-university/pardis/" className="btn btn-line">
                Campus gallery
              </Link>
            </div>
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
