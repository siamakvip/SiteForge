import type { Metadata } from "next";
import Link from "next/link";
import { days, fullSessions, pageMetaMap, sessions } from "@/sites/reshteh-conf/content.en";
import { SiteFooter, SiteNav } from "@/sites/reshteh-conf/components.en";

export const metadata: Metadata = pageMetaMap.aiSession;

export default function AiSessionPage() {
  const s = sessions.find((x) => x.id === "jalase-ai-sakhtafzar");
  const fs = fullSessions["jalase-ai-sakhtafzar"];
  const day = s ? days[s.day] : null;

  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container sess-head">
          {day ? (
            <span className="day-badge">
              {day.label} · {day.date}
            </span>
          ) : null}
          <div>
            <h1>{fs.title}</h1>
            <p className="lead" style={{ marginTop: 12 }}>
              {fs.lead}
            </p>
            {s ? (
              <div className="sess-specs">
                <span className="s-spec">
                  Time: <time>{s.time}</time>
                </span>
                <span className="s-spec">{`${s.hall} Hall`}</span>
                <span className="s-spec">{s.track}</span>
                <span className="s-spec">{`Level: ${s.level}`}</span>
              </div>
            ) : null}
          </div>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="sess-body">
            <article>
              {fs.story.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
              <h3 style={{ margin: "26px 0 10px" }}>What you'll take away</h3>
              <ul className="take-list">
                {fs.takeaways.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </article>
            <aside>
              <figure className="speaker-card">
                <img
                  src={fs.photo.src}
                  alt={fs.photo.alt}
                  width={fs.photo.width}
                  height={fs.photo.height}
                  loading="lazy"
                />
                <figcaption>
                  <span className="sp-name">{fs.speaker}</span>
                  <br />
                  <span className="sp-role">{fs.speakerRole}</span>
                  <span className="sp-bio">{fs.speakerBio}</span>
                </figcaption>
              </figure>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 20 }}>
                <Link href="/en/reshteh-conf/ticket/" className="btn btn-accent">
                  Buy a ticket for this day
                </Link>
                <Link href="/en/reshteh-conf/schedule/" className="btn btn-line">
                  The full day's schedule
                </Link>
              </div>
            </aside>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
