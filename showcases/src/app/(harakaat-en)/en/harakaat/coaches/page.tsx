import type { Metadata } from "next";
import { Reveal } from "@/lib/ui";
import { coaches, pageMetaMap } from "@/sites/harakaat/content.en";
import { SiteFooter, SiteNav } from "@/sites/harakaat/components.en";

export const metadata: Metadata = pageMetaMap.coaches;

export default function CoachesPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container no-line">
          <h1>Coaches</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Four coaches; every class runs with its own dedicated coach. Certifications are
            reviewed every two years, and each coach only teaches within their own field.
          </p>
        </section>

        <section className="u-container no-line">
          <figure className="fig" style={{ maxWidth: 640 }}>
            <img
              src="/img/harakaat/coach-mobility.webp"
              alt="A coach demonstrating a hip stretch on a mat, seen from the side in low light"
              loading="lazy"
              width={900}
              height={675}
            />
            <figcaption>Active work on hip range in the Mobility Flow class, Hall two</figcaption>
          </figure>
        </section>

        <section className="u-container">
          {coaches.map((c, i) => (
            <Reveal key={c.id} delay={i * 40}>
              <div className="coach-row">
                <span className="crow-idx">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <p className="coach-name">{c.name}</p>
                  <p className="coach-field">{c.field}</p>
                  <p className="coach-certs">{c.certs.join(" · ")}</p>
                  <p className="coach-certs">Classes: {c.teaches.join(" and ")}</p>
                </div>
                <p className="coach-note">{c.note}</p>
                <span className="coach-since">Since {c.since}</span>
              </div>
            </Reveal>
          ))}
        </section>

        <section className="cta-band">
          <div className="u-container">
            <h2>Find the right class for you</h2>
            <p className="lead" style={{ marginTop: 10 }}>
              If you do not know where to start, the coach uses your trial session to check your
              level and background and suggests one class.
            </p>
            <div className="hero-cta">
              <a href="/en/harakaat/contact/" className="btn btn-solid">
                Book a trial session
              </a>
              <a href="/en/harakaat/schedule/" className="btn btn-line">
                See the weekly schedule
              </a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
