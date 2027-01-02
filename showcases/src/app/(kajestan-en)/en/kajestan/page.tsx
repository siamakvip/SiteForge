import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import {
  amenities,
  intro,
  pageMetaMap,
  quote,
  reserveHref,
  rooms,
  stats,
} from "@/sites/kajestan/content.en";
import { Hero, RoomCards, SiteFooter, SiteNav } from "@/sites/kajestan/components.en";

export const metadata: Metadata = pageMetaMap.home;

export default function HomePage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <Hero />

        <section className="u-container">
          <h2>{intro.title}</h2>
          <div className="story-cols" style={{ marginTop: 20 }}>
            {intro.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <div className="stats" style={{ marginTop: 42 }}>
            {stats.map((s) => (
              <div className="stat" key={s.label}>
                <span className="big-num">{s.n}</span>
                <p style={{ fontSize: 14, color: "var(--muted-text)", marginTop: 8 }}>{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>Rooms and suites</h2>
            <Link href="/en/kajestan/rooms/">All rooms and rates</Link>
          </div>
          <RoomCards list={rooms.slice(0, 2)} />
        </section>

        <section className="quote-band">
          <div className="u-container">
            <Reveal>
              <blockquote>
                {quote.text}
                <cite>— {quote.cite}</cite>
              </blockquote>
            </Reveal>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>House amenities</h2>
            <Link href="/en/kajestan/amenities/">Amenity opening hours</Link>
          </div>
          <div>
            {amenities.map((a) => (
              <div className="am-row" key={a.id}>
                <h3>{a.label}</h3>
                <p>{a.teaser}</p>
                <time>{a.hours[0][1]}</time>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container cta-band">
          <h2>Reserve your room for the rainy nights</h2>
          <p className="lead" style={{ marginInline: "auto", marginTop: 14 }}>
            Pick a room and two dates; your reservation code is issued on the spot, and cancellation
            stays free until three days before arrival.
          </p>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <Link href={reserveHref} className="btn btn-solid">
              Reserve a room
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
