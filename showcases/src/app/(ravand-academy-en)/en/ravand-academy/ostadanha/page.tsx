import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { instructors, pageMetaMap } from "@/sites/ravand-academy/content.en";
import { SiteFooter, SiteNav } from "@/sites/ravand-academy/components.en";

export const metadata: Metadata = pageMeta({
  site: "Ravand Academy",
  ...pageMetaMap.ostadanha,
  lang: "en",
});

export default function OstandanhaPage() {
  return (
    <>
      <SiteNav />
      <main>
        <header className="u-container page-head">
          <p className="kicker">
            <b>{instructors.length}</b> instructors, all regular faculty
          </p>
          <h1>Ravand's instructors</h1>
          <p className="lead">
            Five people, each drawn from the very work they teach. At Ravand nobody is “just an
            instructor”; every one is a co-founder or a regular collaborator with hands-on
            experience, and every quarter they critique their own syllabus in the syllabus-review
            session.
          </p>
        </header>

        <section style={{ paddingBottom: "clamp(28px, 4vw, 44px)" }}>
          <div className="u-container band-figure">
            <figure>
              <img
                src="/img/ravand/mentor-desk.webp"
                alt="The instructors' desk with assignment folders and notes from the syllabus-review session"
                width={900}
                height={675}
                loading="lazy"
              />
              <figcaption>The instructors' room, before the Spring 2025 syllabus review</figcaption>
            </figure>
            <div>
              <h2>Who teaches at Ravand?</h2>
              <p className="lead" style={{ marginTop: 10 }}>
                Someone who has done the work for years can answer your assignment with real
                examples. That's why Ravand's instructors come from distribution, payments,
                publishing and startup teams — and alongside teaching, they still do that work.
              </p>
              <p style={{ marginTop: 12, fontSize: 14, color: "var(--muted)" }}>
                That's why assignment feedback is line by line: an instructor who has written
                management reports for seven years knows what a manager is really asking.
              </p>
            </div>
          </div>
        </section>

        <section style={{ paddingTop: 0 }}>
          <div className="u-container">
            <div className="inst-list">
              {instructors.map((i, idx) => (
                <Reveal key={i.id} delay={idx * 50}>
                  <article className="inst-row">
                    <span className="inst-row-num" aria-hidden="true">
                      {idx + 1}
                    </span>
                    <div>
                      <h2 className="inst-name" style={{ fontSize: "1.25rem" }}>
                        {i.name}
                      </h2>
                      <p className="inst-role">{i.role}</p>
                    </div>
                    <div className="inst-third">
                      <p className="inst-bio">{i.bio}</p>
                      <p className="inst-teach">
                        <b>Teaches at Ravand: </b>
                        {i.teaches.join(", ")}
                      </p>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>

            <div className="cta-band" style={{ marginTop: "clamp(28px, 5vw, 52px)" }}>
              <div>
                <h2>Want to teach with us?</h2>
                <p>One seat on the teaching team opens up every spring; send us a note through the track advising page.</p>
              </div>
              <Link href="/en/ravand-academy/contact/" className="btn btn-line">
                Message Ravand
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
