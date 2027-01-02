import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMetaMap, studio, team } from "@/sites/par-agency/content.en";
import { SiteFooter, SiteNav } from "@/sites/par-agency/components.en";

export const metadata: Metadata = pageMetaMap.studio;

export default function StudioPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>The Studio</h1>
          <p className="lead">{studio.lead}</p>
        </div>

        <section className="u-container" style={{ borderTop: "none", paddingTop: 0 }}>
          <figure className="case-cover studio-photo">
            <img
              src={studio.image.src}
              alt={studio.image.alt}
              width={studio.image.w}
              height={studio.image.h}
              loading="lazy"
            />
            <figcaption>{studio.caption}</figcaption>
          </figure>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>Three house rules</h2>
          </div>
          {studio.rules.map((r, i) => (
            <Reveal key={r.title} delay={i * 40}>
              <div className="step">
                <span className="step-num">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{r.title}</h3>
                  <p>{r.text}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>Nine people</h2>
            <span className="sec-link">In order of arrival, not of importance</span>
          </div>
          <div className="team-list">
            {team.map((t, i) => (
              <Reveal key={t.name} delay={i * 30}>
                <div className="team-row">
                  <span className="team-num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="team-name">{t.name}</span>
                  <span className="team-role">{t.role}</span>
                  <span className="team-note">{t.note}</span>
                </div>
              </Reveal>
            ))}
          </div>
          <p className="work-note">{studio.note}</p>
        </section>

        <section className="cta-band">
          <div className="u-container">
            <h2>Working with the team</h2>
            <p>
              Every campaign is run by five of these nine people; the same ones who show up at the
              installation too.
            </p>
            <Link href="/en/par-agency/brief/" className="btn">
              Fill in the brief form
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
