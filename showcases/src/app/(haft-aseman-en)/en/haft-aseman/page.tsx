import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import {
  homeFeatured,
  marketAside,
  marketIndex,
  marketIntro,
  listings,
  pageMetaMap,
  serviceTeasers,
  sparkPoints,
  stats,
} from "@/sites/haft-aseman/content.en";
import { Hero, ListingCard, SiteFooter, SiteNav } from "@/sites/haft-aseman/components.en";

export const metadata: Metadata = pageMetaMap.home;

export default function HaftAsemanEnHomePage() {
  return (
    <>
      <SiteNav />
      <main>
        <Hero />

        <section className="market" aria-label="Market index">
          <div className="u-container">
            <div className="market-head">
              <div>
                <p className="kick">{marketIntro.kick}</p>
                <h2>{marketIntro.title}</h2>
              </div>
              <p className="market-note">{marketIntro.note}</p>
            </div>
            <div className="market-in">
              {marketIndex.map((c) => (
                <div key={c.region} className="mcell">
                  <p className="m-region">
                    {c.region} — {c.metric}
                  </p>
                  <p className="m-num">{c.avg}</p>
                  <p className="m-delta">{c.delta} vs. the previous quarter</p>
                  <svg
                    className="spark"
                    width="96"
                    height="28"
                    viewBox="0 0 96 28"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <polyline
                      points={sparkPoints(c.spark)}
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              ))}
            </div>
            <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 14 }}>
              Over the past year we closed {marketAside.deals} deals and arrange about {marketAside.visits} viewings
              a month; these estimates are based on real transactions in these five districts.
            </p>
          </div>
        </section>

        <section className="u-container" aria-label="Haft Aseman in numbers" style={{ paddingTop: "clamp(32px,5vw,56px)" }}>
          <div className="stats">
            {stats.map((s) => (
              <div key={s.label} className="stat">
                <p className="stat-num">{s.num}</p>
                <p className="stat-label">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container sec">
          <div className="sec-head">
            <div>
              <p className="kick">{homeFeatured.kick}</p>
              <h2>{homeFeatured.title}</h2>
            </div>
            <Link href="/en/haft-aseman/listings/" className="sec-link">
              {homeFeatured.link}
            </Link>
          </div>
          <div className="prop-grid">
            {listings.slice(0, 4).map((l, i) => (
              <Reveal key={l.id} delay={i * 50}>
                <ListingCard l={l} />
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container sec" style={{ paddingTop: 0 }}>
          <div className="sec-head">
            <div>
              <p className="kick">Services</p>
              <h2>Four things we do for you</h2>
            </div>
            <Link href="/en/haft-aseman/khadamat/" className="sec-link">
              Details and the fee table
            </Link>
          </div>
          <div className="steps">
            {serviceTeasers.map((s, i) => (
              <div key={s.title} className="step">
                <p className="step-num">{["01", "02", "03", "04"][i]}</p>
                <h4>{s.title}</h4>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
