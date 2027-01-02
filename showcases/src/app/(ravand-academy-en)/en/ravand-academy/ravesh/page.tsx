import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { method, noPromise, pageMetaMap } from "@/sites/ravand-academy/content.en";
import { SiteFooter, SiteNav } from "@/sites/ravand-academy/components.en";

export const metadata: Metadata = pageMeta({
  site: "Ravand Academy",
  ...pageMetaMap.ravesh,
  lang: "en",
});

export default function RaveshPage() {
  return (
    <>
      <SiteNav />
      <main>
        <header className="u-container page-head">
          <p className="kicker">The Ravand method</p>
          <h1>Four steps, no ceremony</h1>
          <p className="lead">
            Every Ravand course runs on these four steps; nothing is hidden and nothing is added.
            If this method doesn't fit the way you learn, it's better to know it here — so neither
            your money nor the instructor's time is wasted.
          </p>
        </header>

        <section style={{ paddingBottom: "clamp(28px, 4vw, 44px)" }}>
          <div className="u-container steps">
            {method.map((s) => (
              <div className="step" key={s.num}>
                <span className="step-num" aria-hidden="true">
                  {s.num}
                </span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section style={{ paddingTop: 0, paddingBottom: "clamp(28px, 4vw, 44px)" }}>
          <div className="u-container band-figure">
            <figure>
              <img
                src="/img/ravand/live-session.webp"
                alt="The biweekly live session: students and instructor around one table with open case files"
                width={900}
                height={675}
                loading="lazy"
              />
              <figcaption>Step four in practice: the Data track's biweekly live session</figcaption>
            </figure>
            <div>
              <h2>Why biweekly live sessions, not weekly?</h2>
              <p className="lead" style={{ marginTop: 10 }}>
                Because between two sessions, the assignment and the feedback get time to settle.
                The live session revolves around your own assignments and real questions — not a
                pre-written lecture.
              </p>
              <p style={{ marginTop: 12, fontSize: 14, color: "var(--muted)" }}>
                Miss a session and you watch the recording and hand in the assignment a week later;
                the rhythm doesn't break.
              </p>
            </div>
          </div>
        </section>

        <section style={{ paddingTop: 0, paddingBottom: "clamp(28px, 4vw, 44px)" }}>
          <div className="u-container">
            <div className="honest">
              <h3>What we do not promise</h3>
              <ul>
                {noPromise.map((n) => (
                  <li key={n.slice(0, 18)}>{n}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section style={{ paddingTop: 0, paddingBottom: "clamp(40px, 7vw, 84px)" }}>
          <div className="u-container">
            <div className="cta-band">
              <div>
                <h2>Does our method fit you?</h2>
                <p>Read each course's syllabus, or talk with us for twenty minutes to choose your track.</p>
              </div>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <Link href="/en/ravand-academy/courses/" className="btn btn-line">
                  Browse the courses
                </Link>
                <Link href="/en/ravand-academy/contact/" className="btn btn-solid">
                  Track advising
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
