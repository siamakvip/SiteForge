import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import {
  courses,
  featureCourseId,
  liveBand,
  method,
  pageMetaMap,
  paths,
  priceText,
  quotes,
  statusLabel,
  syllabi,
} from "@/sites/ravand-academy/content.en";
import { HomeHero, SiteFooter, SiteNav } from "@/sites/ravand-academy/components.en";

export const metadata: Metadata = pageMeta({
  site: "Ravand Academy",
  ...pageMetaMap.home,
  lang: "en",
});

export default function HomePage() {
  const openCourse = courses.find((c) => c.id === "dade-bazargani") ?? courses[0];
  const feature =
    courses.find((c) => c.id === featureCourseId) ?? courses[1];
  const featureWeeks = (syllabi[featureCourseId] ?? []).slice(0, 3);

  return (
    <>
      <SiteNav />
      <main>
        <HomeHero course={openCourse} />

        <section className="sec">
          <div className="u-container">
            <div className="sec-head">
              <h2>Three tracks, three clear intentions</h2>
              <Link href="/en/ravand-academy/courses/" className="sec-link">
                All courses, with filters
              </Link>
            </div>
            <div className="paths">
              {paths.map((p) => (
                <div className="path-col" key={p.id}>
                  <p className="path-num">{p.num}</p>
                  <h3>{p.label}</h3>
                  <p>{p.desc}</p>
                  <ul className="path-courses">
                    {courses
                      .filter((c) => c.path === p.id)
                      .map((c) => (
                        <li key={c.id}>
                          {c.href ? (
                            <Link href={c.href}>{c.title}</Link>
                          ) : (
                            <span className="pc-closed">{c.title}</span>
                          )}
                          <span className="pc-meta">
                            {c.level} — starts {c.start} — {statusLabel[c.status]}
                          </span>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="sec">
          <div className="u-container">
            <div className="sec-head">
              <h2>Look closely at one course</h2>
              <Link href={feature.href ?? "/en/ravand-academy/courses/"} className="sec-link">
                The {feature.title} course page
              </Link>
            </div>
            <Reveal>
              <div className="feature">
                <figure className="feature-figure">
                  <img
                    src={feature.image?.src}
                    alt={feature.image?.alt}
                    width={feature.image?.w}
                    height={feature.image?.h}
                    loading="lazy"
                  />
                  <figcaption>
                    Roadmap critique in the Product track's live session; every case comes to the table.
                  </figcaption>
                </figure>
                <div className="feature-body">
                  <div className="ccard-meta">
                    <span className="tag">{feature.pathLabel}</span>
                    <span className="tag">{feature.level}</span>
                    <span className="tag tag-open">{statusLabel[feature.status]}</span>
                  </div>
                  <h2 style={{ fontSize: "1.5rem", margin: "12px 0 6px" }}>{feature.title}</h2>
                  <p className="lead">{feature.summary}</p>
                  <p style={{ fontSize: 14, marginTop: 8, color: "var(--ink)" }}>
                    Starts {feature.start} — {priceText(feature.price)} — {feature.weeksLabel}
                  </p>
                  <ol className="feature-weeks">
                    {featureWeeks.map((w, i) => (
                      <li key={w.title}>
                        <span className="fw-num">Week {i + 1}</span>
                        <span className="fw-title">{w.title}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="feature-note">
                    The full {feature.weeks}-week syllabus, each week's assignment and the refund
                    policy through the end of week two are written out on the course page.
                  </p>
                  <Link
                    href={feature.href ?? "/en/ravand-academy/courses/"}
                    className="btn btn-line"
                    style={{ marginTop: 16 }}
                  >
                    See the full syllabus
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="sec">
          <div className="u-container live-band">
            <figure>
              <img
                src={liveBand.image.src}
                alt={liveBand.image.alt}
                width={liveBand.image.w}
                height={liveBand.image.h}
                loading="lazy"
              />
              <figcaption>{liveBand.caption}</figcaption>
            </figure>
            <div>
              <h2>{liveBand.title}</h2>
              <p className="lead" style={{ marginTop: 10 }}>
                {liveBand.text}
              </p>
              <ul className="live-points">
                {liveBand.points.map((p) => (
                  <li key={p.b}>
                    <span>
                      <b>{p.b}; </b>
                      {p.t}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="sec">
          <div className="u-container">
            <div className="sec-head">
              <h2>The Ravand method in four steps</h2>
              <Link href="/en/ravand-academy/ravesh/" className="sec-link">
                The method in full
              </Link>
            </div>
            <div className="steps">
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
          </div>
        </section>

        <section className="sec">
          <div className="u-container">
            <div className="sec-head">
              <h2>In our students' words</h2>
            </div>
            <div className="quotes">
              {quotes.map((q) => (
                <blockquote className="quote" key={q.cite}>
                  <p>“{q.text}”</p>
                  <cite>— {q.cite}</cite>
                </blockquote>
              ))}
            </div>
            <Reveal>
              <div className="cta-band" style={{ marginTop: "clamp(28px, 5vw, 52px)" }}>
                <div>
                  <h2>Not sure which track is yours?</h2>
                  <p>Talk with us for twenty minutes by phone; it's free, and nothing is sold in that call.</p>
                </div>
                <Link href="/en/ravand-academy/contact/" className="btn btn-solid">
                  Track advising
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
