import type { Metadata } from "next";
import Link from "next/link";
import { Marquee, Reveal } from "@/lib/ui";
import { hero, manifest, marqueeNames, pageMetaMap, services, works } from "@/sites/par-agency/content.en";
import { SiteFooter, SiteNav, WorkIndex } from "@/sites/par-agency/components.en";

export const metadata: Metadata = pageMetaMap.home;

export default function HomePage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="hero-poster">
          <div className="u-container">
            <p className="hero-kicker">{hero.kicker}</p>
            <h1 className="hero-title">
              {hero.title.line1}
              <br />
              {hero.title.line2Pre}
              <span className="accent-word">{hero.title.line2Accent}</span>
              {hero.title.line2Post}
            </h1>
            <p className="lead">{hero.lead}</p>
            <div className="hero-cta">
              {hero.cta.map((c) => (
                <Link key={c.href} href={c.href} className={c.solid ? "btn btn-solid" : "btn"}>
                  {c.label}
                </Link>
              ))}
            </div>
            <div className="hero-stats">
              {hero.stats.map((s) => (
                <div className="stat" key={s.label}>
                  <b>{s.value}</b>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <Marquee items={marqueeNames} />

        <section className="u-container">
          <div className="sec-head">
            <h2>Recent work</h2>
            <Link href="/en/par-agency/work/" className="sec-link">
              Full work index
            </Link>
          </div>
          <WorkIndex items={works.slice(0, 3)} filters={false} />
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
            <h2>What we do best</h2>
            <Link href="/en/par-agency/services/" className="sec-link">
              All services and process
            </Link>
          </div>
          <div className="svc-index">
            {services.map((s, i) => (
              <Reveal key={s.title} delay={i * 50}>
                <div className="svc-row">
                  <span className="svc-num">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="cta-band">
          <div className="u-container">
            <h2>Got a brief?</h2>
            <p>
              Our form is one page, not forty. Fill it in and hear back within 48 working hours — a
              no or a yes, both stated plainly.
            </p>
            <Link href="/en/par-agency/brief/" className="btn">
              Fill in the brief form
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
