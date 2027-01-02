import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap, phases } from "@/sites/rokh-studio/content.en";
import { SiteFooter, SiteNav } from "@/sites/rokh-studio/components.en";

export const metadata: Metadata = pageMetaMap.services;

export default function RokhEnServicesPage() {
  return (
    <>
      <SiteNav />
      <main id="rokh-main">
        <div className="u-container pagehead">
          <span className="idx">03 — Services</span>
          <h1>Three phases, each with a deliverable and a price range.</h1>
          <p className="lead">
            Our work has {phases.length} phases; each phase carries its own written deliverable,
            duration and price range. The prices are the 2025 ranges and are written into the
            contract before the second meeting.
          </p>
        </div>

        <section className="u-container">
          <div className="phases">
            {phases.map((p) => (
              <div className="phase" key={p.num}>
                <span className="phase-num">{p.num}</span>
                <div>
                  <h3>{p.title}</h3>
                  <div className="phase-meta">
                    <span>Duration: {p.duration}</span>
                    <span>Price range: {p.price}</span>
                  </div>
                  <p style={{ color: "var(--muted)" }}>{p.intro}</p>
                  <ul className="dlist">
                    {p.deliverables.map((d, i) => (
                      <li key={d}>
                        <span className="dn">{i + 1}</span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <span className="idx">04</span>
            <h2>A few practical notes</h2>
          </div>
          <p style={{ marginBottom: 14 }}>
            Phase 2 never runs without Phase 1; an identity without strategy becomes a set of
            preferences, not a system. Phase 3 is for clients who already hold an identity and want
            their site or product built on that same system.
          </p>
          <p style={{ marginBottom: 22 }}>
            Each phase closes with a fifty-minute presentation meeting; the minutes of that meeting
            serve as the acceptance document for the deliverable.
          </p>
          <Link href="/en/rokh-studio/contact/" className="btn btn-solid">
            Request a proposal
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
