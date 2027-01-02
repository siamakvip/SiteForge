import type { Metadata } from "next";
import { aboutStory, advisors, brand, ethics, pageMetaMap, stats } from "@/sites/haft-aseman/content.en";
import { SiteFooter, SiteNav } from "@/sites/haft-aseman/components.en";

export const metadata: Metadata = pageMetaMap.about;

export default function AboutEnPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <p className="kick">About us</p>
          <h1>A family group that works in five districts and nowhere else</h1>
          <p className="lead" style={{ marginTop: 10 }}>
            {brand.tagline}
          </p>
        </div>

        <section className="u-container" aria-label="Haft Aseman in numbers" style={{ paddingBottom: "clamp(24px,4vw,40px)" }}>
          <div className="stats">
            {stats.map((s) => (
              <div key={s.label} className="stat">
                <p className="stat-num">{s.num}</p>
                <p className="stat-label">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container sec-tight split">
          <div className="prose">
            <h2>From 2011 to today</h2>
            {aboutStory.map((t, i) => (
              <p key={i} style={{ marginTop: i === 0 ? 12 : undefined }}>
                {t}
              </p>
            ))}
          </div>
          <div>
            <h2 style={{ marginBottom: 12 }}>Our written code of ethics</h2>
            <ol className="ethics">
              {ethics.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ol>
            <p className="form-hint" style={{ marginTop: 10 }}>
              These five clauses are printed and sit on every advisor's desk; if you ever see us break one, tell
              Sohrab Asemani directly.
            </p>
          </div>
        </section>

        <section className="u-container sec-tight" style={{ paddingBottom: 64 }}>
          <div className="sec-head">
            <div>
              <p className="kick">Team</p>
              <h2>Four dedicated advisors, not a call-centre queue</h2>
            </div>
          </div>
          <div className="advisors">
            {advisors.map((a) => (
              <div key={a.name} className="advisor">
                <span className="initials" aria-hidden="true">
                  {a.initial}
                </span>
                <div>
                  <h3>{a.name}</h3>
                  <p className="adv-role">{a.role}</p>
                  <p className="adv-note">{a.note}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
