import type { Metadata } from "next";
import { Reveal } from "@/lib/ui";
import { brand, pageMetaMap, studioAwards, team } from "@/sites/noor/content.en";
import { SiteFooter, SiteNav } from "@/sites/noor/components.en";

export const metadata: Metadata = pageMetaMap.studio;

export default function StudioPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <h1>Atelier</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Five people, one big table, and one simple rule: no design gets signed off without the person who is going to live in it.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <figure style={{ maxWidth: 760 }}>
            <img
              src="/img/noor/studio-team.webp"
              alt="The atelier worktables with drawings and models"
              width={1344}
              height={768}
              style={{ borderRadius: 2, width: "100%", height: "auto" }}
            />
            <figcaption style={{ color: "var(--muted)", fontSize: 13, marginTop: 8 }}>
              Third floor, Morad Dead End — where everything starts.
            </figcaption>
          </figure>
        </section>

        <section className="u-container">
          <h2>Team</h2>
          <div className="team-list" style={{ marginTop: 20 }}>
            {team.map((t, i) => (
              <Reveal key={t.name} delay={i * 40}>
                <div className="team-row">
                  <span className="num" style={{ fontSize: "1.3rem" }}>
                    {["01", "02", "03", "04", "05"][i]}
                  </span>
                  <span>
                    <strong style={{ fontWeight: 600 }}>{t.name}</strong>
                    <br />
                    <span className="team-role">{t.role}</span>
                  </span>
                  <span className="team-role">{t.note}</span>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container">
          <h2>Two notes from outside</h2>
          <ul style={{ marginTop: 14 }}>
            {studioAwards.map((a) => (
              <li key={a} style={{ padding: "6px 0", color: "var(--muted)", listStyle: "none" }}>
                — {a}
              </li>
            ))}
          </ul>
          <p style={{ marginTop: 20, color: "var(--muted)", fontSize: 14 }}>
            {brand.name} has worked at this address since {brand.since}.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
