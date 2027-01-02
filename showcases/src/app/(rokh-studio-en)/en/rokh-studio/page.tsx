import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { hero, manifest, pageMetaMap, phases, work } from "@/sites/rokh-studio/content.en";
import { SiteFooter, SiteNav, WorkTable } from "@/sites/rokh-studio/components.en";

export const metadata: Metadata = pageMetaMap.home;

export default function RokhEnHomePage() {
  return (
    <>
      <SiteNav />
      <main id="rokh-main">
        <div className="u-container hero">
          <div>
            <span className="idx">{hero.index} — Design Studio</span>
            <h1>
              {hero.title[0]}
              <br />
              {hero.title[1]}
            </h1>
            <p className="lead" style={{ marginTop: 18 }}>
              {hero.lead}
            </p>
            <div className="hero-meta">
              {hero.meta.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 30, flexWrap: "wrap" }}>
              <Link href="/en/rokh-studio/work/" className="btn btn-solid">
                Work Index
              </Link>
              <Link href="/en/rokh-studio/contact/" className="btn btn-line">
                Start a project
              </Link>
            </div>
          </div>
          <nav className="toc" aria-label="Page index">
            <p className="toc-title">Page index</p>
            {hero.toc.map((t) => (
              <Link key={t.num} href={t.href}>
                <span className="tocnum">{t.num}</span>
                <span>{t.label}</span>
              </Link>
            ))}
          </nav>
        </div>

        <section className="u-container">
          <div className="sec-head">
            <span className="idx">01</span>
            <h2>Work Index</h2>
            <Link href="/en/rokh-studio/work/" className="sec-link">
              Full index — 10 rows
            </Link>
          </div>
          <WorkTable rows={work.slice(0, 5)} />
          <p className="mono" style={{ marginTop: 14 }}>
            Hovering a row keeps the project cover beside the cursor; clicking opens the project
            summary.
          </p>
        </section>

        <section className="manifest">
          <div className="u-container">
            <Reveal>
              <blockquote>
                {manifest.quote}
                <cite>— {manifest.cite}</cite>
              </blockquote>
            </Reveal>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <span className="idx">02</span>
            <h2>Three phases, three fixed deliverables</h2>
            <Link href="/en/rokh-studio/services/" className="sec-link">
              Deliverables and price per phase
            </Link>
          </div>
          <div className="phases">
            {phases.map((p) => (
              <div className="phase" key={p.num}>
                <span className="phase-num">{p.num}</span>
                <div>
                  <h3>{p.title}</h3>
                  <div className="phase-meta">
                    <span>Duration: {p.duration}</span>
                    <span>Price range: {p.price}</span>
                  </div>
                  <p style={{ color: "var(--muted)", fontSize: 15 }}>{p.intro}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <span className="idx">03</span>
            <h2>Journal</h2>
            <Link href="/en/rokh-studio/journal/" className="sec-link">
              All notes
            </Link>
          </div>
          <div className="jlist">
            <Link className="jrow" href="/en/rokh-studio/journal/yaddasht-07/">
              <span className="jn">07</span>
              <span>
                <span className="jtitle">Why 80-page brand books fail</span>
                <span className="jexcerpt">
                  A brand book is a reference, not a showpiece. We define the minimum that works
                  and leave the rest to the project&apos;s day-to-day decisions.
                </span>
              </span>
              <span className="jdate">May 2025</span>
            </Link>
            <div className="jrow">
              <span className="jn">06</span>
              <span>
                <span className="jtitle">We name the price before the second meeting</span>
                <span className="jexcerpt">
                  After two meetings, a client should never still be guessing what the project will
                  cost.
                </span>
              </span>
              <span className="jdate">December 2024</span>
            </div>
            <div className="jrow">
              <span className="jn">05</span>
              <span>
                <span className="jtitle">Four signs an identity will be redesigned within a year</span>
                <span className="jexcerpt">
                  Identities that begin with a color trend end with the next one.
                </span>
              </span>
              <span className="jdate">October 2024</span>
            </div>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <span className="idx">04</span>
            <h2>A project on the horizon?</h2>
          </div>
          <p className="lead" style={{ marginBottom: 22 }}>
            Tell us about your business and its audience; the first fifty-minute meeting is free.
            The price range is stated before the second meeting.
          </p>
          <Link href="/en/rokh-studio/contact/" className="btn btn-solid">
            New project form
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
