import type { Metadata } from "next";
import Link from "next/link";
import { halls, pageMetaMap, venue } from "@/sites/reshteh-conf/content.en";
import { SiteFooter, SiteNav } from "@/sites/reshteh-conf/components.en";

export const metadata: Metadata = pageMetaMap.mahal;

export default function MahalPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 28px" }}>
          <span className="sec-label">The venue</span>
          <h1>{venue.name}</h1>
          <p className="lead" style={{ marginTop: 12 }}>{venue.address}</p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <figure className="venue-fig">
            <img
              src={venue.image.src}
              alt={venue.image.alt}
              width={venue.image.width}
              height={venue.image.height}
              loading="lazy"
            />
          </figure>
        </section>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="sec-head">
            <h2>The halls</h2>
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

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="venue-grid">
            <div>
              <h2 style={{ marginBottom: 6 }}>Getting there</h2>
              <dl className="access-dl">
                {venue.access.map((a) => (
                  <div key={a.k}>
                    <dt>{a.k}</dt>
                    <dd>{a.v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <h2 style={{ marginBottom: 6 }}>Where to stay</h2>
              {venue.stay.map((s) => (
                <div className="stay-row" key={s.name}>
                  <span className="stay-name">{s.name}</span>
                  <span className="stay-note">{s.note}</span>
                  <span className="stay-dist">{s.dist}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="u-container" style={{ borderTop: "none", paddingBottom: 64 }}>
          <div className="scholar-meta">
            <p style={{ color: "var(--ink)" }}>Accessibility</p>
            <p>{venue.accessNote}</p>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
            <Link href="/en/reshteh-conf/ticket/" className="btn btn-accent">
              Buy a ticket
            </Link>
            <Link href="/en/reshteh-conf/contact/" className="btn btn-line">
              Ask the secretariat
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
