import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { Reveal } from "@/lib/ui";
import { meta, aboutIntro, timeline, team, certifications, certNote } from "@/sites/sabalan-industry/content.en";
import { SiteFooter, SiteNav } from "@/sites/sabalan-industry/components.en";

export const metadata: Metadata = pageMeta({
  site: "Sabalan Industry",
  title: meta.about.title,
  description: meta.about.description,
  lang: "en",
  ogImage: "/img/sabalan/factory-hall.webp",
});

export default function AboutPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container" style={{ padding: "clamp(40px,7vw,72px) 0 8px" }}>
          <h1>About the factory</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            {aboutIntro[0]}
          </p>
        </div>

        <section className="u-container sec" style={{ borderTop: "none" }}>
          <div className="sheet-grid">
            <div>
              <figure className="sheet-img">
                <img
                  src="/img/sabalan/factory-hall.webp"
                  alt="The assembly hall of the Sabalan Industry factory at Sabalan Industrial Park"
                  width={900}
                  height={514}
                  loading="lazy"
                />
                <figcaption>Assembly hall — lines under construction and final testing</figcaption>
              </figure>
              <p>{aboutIntro[1]}</p>
            </div>
            <div>
              <figure className="sheet-img">
                <img
                  src="/img/sabalan/workshop-weld.webp"
                  alt="Machine frames being welded with MIG at the fabrication shop"
                  width={900}
                  height={675}
                  loading="lazy"
                />
                <figcaption>Welding shop — every frame reaches assembly with an inspection sheet</figcaption>
              </figure>
              <div className="tour">Factory floor tours: Thursdays at 10:00; arrange in advance with the technical office.</div>
            </div>
          </div>
        </section>

        <section className="u-container sec sec-plain">
          <div className="sec-head">
            <span className="sec-k">01</span>
            <h2>A 26-year timeline</h2>
          </div>
          <div className="timeline">
            {timeline.map((t) => (
              <div key={t.year} className="tl-item">
                <span className="tl-year">{t.year}</span>
                <h3>{t.title}</h3>
                <p>{t.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container sec sec-plain">
          <div className="sec-head">
            <span className="sec-k">02</span>
            <h2>The 14-person team</h2>
          </div>
          <div className="team-grid">
            {team.map((m, i) => (
              <div key={m.name} className="team-row">
                <span className="team-idx">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <span className="team-name">{m.name}</span>
                  <span className="team-role"> — {m.role}</span>
                  <p className="team-note">{m.note}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container sec sec-plain">
          <div className="sec-head">
            <span className="sec-k">03</span>
            <h2>Certificates</h2>
          </div>
          <div className="cert-list">
            {certifications.map((c) => (
              <Reveal key={c.title}>
                <div className="cert-row">
                  <span className="cert-title">{c.title}</span>
                  <span className="cert-text">{c.text}</span>
                  <span className="cert-tag">Site demo sample</span>
                </div>
              </Reveal>
            ))}
          </div>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 14 }}>{certNote}</p>
        </section>

        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>See the halls up close</h2>
              <p>To arrange a factory tour or a technical meeting with the design unit, book a slot through the inquiry page.</p>
            </div>
            <Link href="/en/sabalan-industry/contact/" className="btn btn-acc">
              Book a visit
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
