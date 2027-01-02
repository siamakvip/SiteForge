import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { RiskNote, SiteFooter, SiteNav } from "@/sites/sarmaye-negar/components.en";
import { brand, feeModel, pageMetaMap, team } from "@/sites/sarmaye-negar/content.en";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: pageMetaMap.team.title,
  description: pageMetaMap.team.description,
  lang: "en",
});

const NO = ["01", "02", "03", "04", "05", "06"];

export default function TeamPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 26px" }}>
          <h1>Team</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            {team.lead}
          </p>
        </div>

        <section className="no-line u-container">
          <figure className="team-fig">
            <img src={team.image.src} alt={team.image.alt} width={1344} height={768} loading="lazy" />
            <figcaption>{team.image.caption}</figcaption>
          </figure>

          <div className="team-list">
            {team.members.map((m, i) => (
              <Reveal key={m.name} delay={i * 40}>
                <div className="team-row">
                  <span className="team-no">{NO[i]}</span>
                  <span>
                    <span className="team-name">{m.name}</span>
                    <span className="team-role">{m.role}</span>
                  </span>
                  <span className="team-note">{m.note}</span>
                </div>
              </Reveal>
            ))}
          </div>

          <div className="duo" style={{ marginTop: "clamp(30px,5vw,54px)" }}>
            <div>
              <h2>{feeModel.title}</h2>
              <ul style={{ marginTop: 12 }}>
                {feeModel.lines.map((l) => (
                  <li
                    key={l}
                    style={{
                      listStyle: "none",
                      padding: "8px 0 8px 18px",
                      position: "relative",
                      fontSize: 14.5,
                    }}
                  >
                    <span aria-hidden="true" style={{ position: "absolute", insetInlineStart: 0, color: "var(--accent)" }}>
                      —
                    </span>
                    {l}
                  </li>
                ))}
              </ul>
              <Link href="/en/sarmaye-negar/about/" className="sec-link" style={{ display: "inline-block", marginTop: 14 }}>
                The code of ethics and the manifesto
              </Link>
            </div>
            <RiskNote />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
