import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import {
  classes,
  contactInfo,
  levelOrder,
  pageMetaMap,
  rules,
  slotCountFor,
  slotsByDay,
  stats,
} from "@/sites/harakaat/content.en";
import { Hero, SiteFooter, SiteNav } from "@/sites/harakaat/components.en";

export const metadata: Metadata = pageMetaMap.home;

export default function HomePage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <Hero />

        <div className="u-container" style={{ marginTop: "clamp(28px, 4vw, 48px)" }}>
          <div className="stats">
            {stats.map((s) => (
              <div className="stat" key={s.label}>
                <b>{s.n}</b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        <section className="u-container no-line">
          <div className="sec-head">
            <h2>Weekly schedule</h2>
            <Link href="/en/harakaat/schedule/" className="sec-link">
              All days &amp; online booking
            </Link>
          </div>
          <div className="tbl-wrap">
            <table className="sched-table">
              <thead>
                <tr>
                  <th scope="col">Time</th>
                  <th scope="col">Class</th>
                  <th scope="col">Coach</th>
                  <th scope="col">Hall</th>
                </tr>
              </thead>
              <tbody>
                {slotsByDay[0].map((s) => (
                  <tr key={s.key}>
                    <td className="t-time">{s.time}</td>
                    <td>{s.className}</td>
                    <td className="t-muted">{s.coach}</td>
                    <td className="t-muted">{s.room}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="tbl-note">
            A sample from Saturday; every class holds 12 people and booking closes two hours before
            the start. The other days and online booking are on the schedule page.
          </p>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>Classes</h2>
            <Link href="/en/harakaat/classes/" className="sec-link">
              All classes &amp; the level filter
            </Link>
          </div>
          <div>
            {classes.map((c, i) => (
              <Reveal key={c.id} delay={i * 30}>
                <div className="crow">
                  <span className="crow-idx">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <p className="crow-name">{c.name}</p>
                    <p className="crow-focus">{c.focus}</p>
                  </div>
                  <div className="crow-meta">
                    <span>
                      {c.type} — coached by {c.coach}
                    </span>
                    <span className="dots">
                      <span className="dotset" role="img" aria-label={`Level: ${c.level}`}>
                        {levelOrder.map((l, li) => (
                          <i
                            key={l}
                            className={li <= levelOrder.indexOf(c.level) ? "dot on" : "dot"}
                          />
                        ))}
                      </span>
                      {c.level} · {slotCountFor(c.name)} slots a week
                    </span>
                  </div>
                  <div className="crow-action">
                    {c.detailHref ? (
                      <Link href={c.detailHref} className="crow-link">
                        Session structure
                      </Link>
                    ) : (
                      <span className="t-muted">Days it runs are on the schedule</span>
                    )}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>The space &amp; house rules</h2>
          </div>
          <div className="splits">
            <figure className="fig">
              <img
                src={contactInfo.image.src}
                alt={contactInfo.image.alt}
                loading="lazy"
                width={900}
                height={675}
              />
              <figcaption>{contactInfo.image.caption}</figcaption>
            </figure>
            <div>
              <p className="lead" style={{ marginBottom: 22 }}>
                Hall one is for free weights and the rower; hall two is for mobility and
                stretching. Rubber flooring, high ceilings and separate sound for each hall. These
                few simple rules are what keep the classes in order.
              </p>
              {rules.map((r) => (
                <div className="rule" key={r.n}>
                  <span className="rule-n">{r.n}</span>
                  <div>
                    <h3>{r.title}</h3>
                    <p>{r.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="cta-band">
          <div className="u-container">
            <h2>A trial session, once per person</h2>
            <p className="lead" style={{ marginTop: 10 }}>
              Train 45 minutes of one class with that slot&apos;s own coach, then decide on a plan.
            </p>
            <div className="hero-cta">
              <Link href="/en/harakaat/contact/" className="btn btn-solid">
                Book a trial session
              </Link>
              <Link href="/en/harakaat/plans/" className="btn btn-line">
                Compare plans
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
