import type { Metadata } from "next";
import Link from "next/link";
import { Lightbox, Reveal } from "@/lib/ui";
import { caseKetab, pageMetaMap } from "@/sites/par-agency/content.en";
import { SiteFooter, SiteNav } from "@/sites/par-agency/components.en";

export const metadata: Metadata = pageMetaMap.ketab;

const SECTIONS = [
  { title: "The problem", body: caseKetab.issue },
  { title: "The idea", body: caseKetab.idea },
  { title: "The execution", body: caseKetab.execution },
] as const;

export default function CampKetabPage() {
  const c = caseKetab;
  return (
    <>
      <SiteNav />
      <main id="main">
        <article>
          <header className="u-container case-head">
            <p className="case-kicker">
              <Link href="/en/par-agency/work/">Work</Link> / Campaign — {c.year} / {c.sector}
            </p>
            <h1>{c.campaign}</h1>
            <p className="lead">{c.summary}</p>
          </header>

          <div className="u-container">
            <figure className="case-cover">
              <img src={c.cover.src} alt={c.cover.alt} width={c.cover.w} height={c.cover.h} />
              <figcaption>{c.cover.caption}</figcaption>
            </figure>

            <table className="spec-table">
              <tbody>
                {c.specs.map(([k, v]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {SECTIONS.map((s, i) => (
            <Reveal key={s.title}>
              <section className="u-container case-sec" style={{ borderTop: "1px solid var(--line)" }}>
                <span className="case-sec-num">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h2>{s.title}</h2>
                  {s.body.map((p, j) => (
                    <p key={j}>{p}</p>
                  ))}
                </div>
              </section>
            </Reveal>
          ))}

          <Reveal>
            <section className="u-container case-sec" style={{ borderTop: "1px solid var(--line)" }}>
              <span className="case-sec-num">{String(4).padStart(2, "0")}</span>
              <div>
                <h2>The result</h2>
                <p>
                  For a photo-free campaign on a small budget, the numbers are respectable; not a
                  revolution, but clear. Three weeks later, we had this:
                </p>
                <div className="case-stats">
                  {c.stats.map((s) => (
                    <div className="case-stat" key={s.label}>
                      <b>{s.value}</b>
                      <span>{s.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </Reveal>

          <section className="u-container" style={{ borderTop: "1px solid var(--line)" }}>
            <h2>Campaign gallery</h2>
            <p className="gallery-note">Tap any image to enlarge it.</p>
            <Lightbox photos={c.gallery} />
          </section>

          <section className="cta-band">
            <div className="u-container">
              <h2>Previous campaign</h2>
              <p>
                The “With the Pulp” campaign for Narenj Beverage; the same rule with a different
                tool: one honest sentence on the city's walls.
              </p>
              <div className="cta-actions">
                <Link href="/en/par-agency/work/camp-narenj/" className="btn">
                  See the “With the Pulp” campaign
                </Link>
                <Link href="/en/par-agency/work/" className="btn btn-line">
                  All work
                </Link>
              </div>
            </div>
          </section>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
