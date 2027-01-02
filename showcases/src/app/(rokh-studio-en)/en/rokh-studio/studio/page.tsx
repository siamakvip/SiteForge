import type { Metadata } from "next";
import { pageMetaMap, studio, team } from "@/sites/rokh-studio/content.en";
import { SiteFooter, SiteNav } from "@/sites/rokh-studio/components.en";

export const metadata: Metadata = pageMetaMap.studio;

export default function RokhEnStudioPage() {
  return (
    <>
      <SiteNav />
      <main id="rokh-main">
        <div className="u-container pagehead">
          <span className="idx">02 — Studio</span>
          <h1>Four people, one room, five written rules.</h1>
          <p className="lead">
            Rokh Studio has worked in Karim Khan since 2018. No meeting runs past fifty minutes,
            and no decision is made without a written record.
          </p>
        </div>

        <section className="u-container">
          <figure className="wall-figure" style={{ maxWidth: 760 }}>
            <img
              src={studio.wall.src}
              alt={studio.wall.alt}
              width={studio.wall.w}
              height={studio.wall.h}
              loading="lazy"
            />
            <figcaption>{studio.wall.caption}</figcaption>
          </figure>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <span className="idx">01</span>
            <h2>The fifty-minute method</h2>
          </div>
          <div className="rules">
            {studio.rules.map((r) => (
              <div className="rule" key={r.num}>
                <span className="rn">{r.num}</span>
                <div>
                  <h3 style={{ marginBottom: 6 }}>{r.title}</h3>
                  <p>{r.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <span className="idx">02</span>
            <h2>The team</h2>
          </div>
          <div className="team-list">
            {team.map((t, i) => (
              <div className="trow" key={t.name}>
                <span className="tn">{["01", "02", "03", "04"][i]}</span>
                <span>
                  <strong style={{ fontWeight: 600 }}>{t.name}</strong>
                  <br />
                  <span className="trole">{t.role}</span>
                </span>
                <span className="tnote">{t.note}</span>
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
