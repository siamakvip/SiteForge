import type { Metadata } from "next";
import Link from "next/link";
import { brand, days, halls, hero, pageMetaMap, sessionsByDay, speakers } from "@/sites/reshteh-conf/content.en";
import { Countdown, SiteFooter, SiteNav } from "@/sites/reshteh-conf/components.en";

export const metadata: Metadata = pageMetaMap.home;

export default function HomePage() {
  return (
    <>
      <SiteNav />
      <main>
        {/* Hero — the conference poster */}
        <div className="hero">
          <div className="u-container">
            <div className="hero-in">
              <div className="hero-num" aria-hidden="true">
                {"04"}
              </div>
              <div>
                <span className="hero-kicker">{brand.edition} — {brand.focus}</span>
                <h1>
                  {hero.titleA}
                  <br />
                  <span className="t-accent">{hero.titleB}</span>
                </h1>
                <p className="lead hero-lead">{hero.lead}</p>
                <div className="hero-meta">
                  <span>{brand.dates}</span>
                  <span>{brand.place}</span>
                  {brand.stats.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </div>
                <div className="hero-cta">
                  <Link href={hero.cta.href} className="btn btn-accent">
                    {hero.cta.label}
                  </Link>
                  <Link href={hero.secondary.href} className="btn btn-line">
                    {hero.secondary.label}
                  </Link>
                </div>
              </div>
            </div>
            <Countdown />
          </div>
        </div>

        {/* Stage band */}
        <figure className="stage-band">
          <img
            src={hero.image.src}
            alt={hero.image.alt}
            width={1344}
            height={768}
            fetchPriority="high"
          />
          <figcaption className="stage-caption">{hero.caption}</figcaption>
        </figure>

        {/* The program at a glance */}
        <section className="u-container" style={{ borderBottom: "none" }}>
          <div className="sec-head">
            <h2>The program at a glance</h2>
            <Link href="/en/reshteh-conf/schedule/" className="sec-link">
              Full session calendar
            </Link>
          </div>
          <div className="day-grid">
            {days.map((d, i) => {
              const list = sessionsByDay(i as 0 | 1 | 2).slice(0, 3);
              return (
                <div key={d.key} className={i === 0 ? "day-col hot" : "day-col"}>
                  <div className="day-col-head">
                    <h3>
                      {d.label} — {d.date}
                    </h3>
                    <span className="day-hours">{d.hours}</span>
                  </div>
                  {list.map((s) => (
                    <div className="day-row" key={s.id}>
                      <span className="t-time">{s.time}</span>
                      <span>
                        <span className="day-row-title">{s.title}</span>
                        <span className="day-row-sp">{s.speaker}</span>
                      </span>
                    </div>
                  ))}
                  <div className="day-foot">
                    <Link href="/en/reshteh-conf/schedule/" className="sec-link">
                      {`See all of ${d.label} in the calendar`}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Featured speakers */}
        <section className="u-container" style={{ borderBottom: "none" }}>
          <div className="sec-head">
            <h2>Featured speakers</h2>
            <Link href="/en/reshteh-conf/speakers/" className="sec-link">
              All 12 speakers
            </Link>
          </div>
          <div className="sp-list" style={{ marginTop: 0 }}>
            {speakers.slice(0, 4).map((sp) => (
              <div key={sp.name} className={sp.photo ? "sp-row" : "sp-row no-photo"}>
                {sp.photo ? (
                  <img
                    className="sp-photo"
                    src={sp.photo.src}
                    alt={sp.photo.alt}
                    loading="lazy"
                    width={84}
                    height={84}
                  />
                ) : null}
                <div>
                  <span className="sp-name">{sp.name}</span>
                  <br />
                  <span className="sp-track">{sp.track}</span>
                </div>
                <div>
                  <span className="sp-role">{sp.role}</span>
                </div>
                <div className="sp-sessions">
                  <span>{sp.bio}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Halls */}
        <section className="u-container" style={{ borderBottom: "none" }}>
          <div className="sec-head">
            <h2>Three halls, three moods</h2>
            <Link href="/en/reshteh-conf/mahal/" className="sec-link">
              Venue and access
            </Link>
          </div>
          <div className="venue-grid">
            <table className="hall-table">
              <tbody>
                {halls.map((h) => (
                  <tr key={h.id}>
                    <td>
                      <strong style={{ fontWeight: 600 }}>{h.name}</strong>
                      <span style={{ display: "block", color: "var(--muted)", fontSize: 13 }}>
                        {h.cap}
                      </span>
                    </td>
                    <td>{h.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div>
              <p className="lead" style={{ fontSize: "1rem" }}>
                {brand.place}; three halls a three-minute walk apart, so moving between sessions
                never breaks the plan. Workshops in Baft Hall run with separate registration and
                limited capacity.
              </p>
              <p style={{ marginTop: 12 }}>1,200 seats across three days; the halls' true capacity.</p>
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="cta-band" style={{ borderBottom: "none" }}>
          <div className="u-container">
            <h2>Reserve your three-day seat</h2>
            <p className="lead">
              Three ticket tiers with transparent pricing; plus a student scholarship for eighty
              people, backed by our supporters.
            </p>
            <div className="hero-cta">
              <Link href="/en/reshteh-conf/ticket/" className="btn btn-accent">
                See the ticket tiers
              </Link>
              <Link href="/en/reshteh-conf/contact/" className="btn btn-line">
                Contact the secretariat
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
