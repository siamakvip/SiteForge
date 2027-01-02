import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { faculties, pageMetaMap, type Faculty } from "@/sites/afaq-university/content.en";
import { SiteFooter, SiteNav } from "@/sites/afaq-university/components.en";

export const metadata: Metadata = pageMeta({
  site: "Afaq University",
  ...pageMetaMap.faculties,
  lang: "en",
});

export default function FacultiesPage() {
  const totalFields = faculties.reduce((sum, f) => sum + f.fields.length, 0);
  const entryOf = (f: Faculty) =>
    f.specs.find(([k]) => k === "Entry" || k === "Entrance exam");

  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>Faculties</h1>
          <p className="lead">
            Afaq University has {faculties.length} faculties and {totalFields} undergraduate
            programs; each faculty in its own building, with a dedicated lab or studio and small
            class groups.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="fgrid fgrid-2">
            {faculties.map((f, i) => (
              <Reveal key={f.id} delay={i * 50}>
                <article className="fcard">
                  <img
                    src={f.image.src}
                    alt={f.image.alt}
                    width={f.image.width}
                    height={f.image.height}
                    loading="lazy"
                  />
                  <div className="fcard-body">
                    <span className="fnum">{f.num}</span>
                    <h3>{f.name}</h3>
                    <p className="fcard-sub">{f.desc}</p>
                    <p className="fcard-fields">{f.sub}</p>
                    {f.href ? (
                      <Link href={f.href} className="fcard-link">
                        Faculty page and programs
                      </Link>
                    ) : (
                      <span
                        className="fcard-link"
                        style={{ textDecoration: "none", color: "var(--muted)" }}
                      >
                        {f.fields.length} programs — in the 2025 admissions prospectus
                      </span>
                    )}
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <div>
              <h2>Faculties and programs index</h2>
              <p>A one-glance table for comparing programs before you choose.</p>
            </div>
            <Link href="/en/afaq-university/ghabul/" className="sec-link">
              Admissions rules and dates
            </Link>
          </div>
          <div className="table-wrap">
            <table className="dates-table">
              <thead>
                <tr>
                  <th>Faculty</th>
                  <th>Programs</th>
                  <th>Entry</th>
                  <th>Dedicated workspace</th>
                </tr>
              </thead>
              <tbody>
                {faculties.map((f) => (
                  <tr key={f.id}>
                    <td>
                      {f.href ? <Link href={f.href}>{f.name}</Link> : f.name}
                    </td>
                    <td>{f.fields.map((p) => p.name).join(", ")}</td>
                    <td>
                      {entryOf(f)?.[1] ?? "Academic record review"}
                    </td>
                    <td>{f.labs.map((l) => l.name).join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 16 }}>
            Each program's intake capacity is listed in the 2025 admissions prospectus; for finer
            questions, contact the admissions office.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
