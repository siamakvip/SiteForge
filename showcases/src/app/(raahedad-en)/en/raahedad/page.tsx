import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import {
  ayatHome,
  maqalat,
  pageMetaMap,
  vokala,
} from "@/sites/raahedad/content.en";
import { HozehBlocks, Hero, SiteFooter, SiteNav } from "@/sites/raahedad/components.en";

export const metadata: Metadata = pageMetaMap.home;

export default function HomePage() {
  return (
    <>
      <SiteNav />
      <main id="rd-main">
        <Hero />

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">01</span>
              <h2>The two core practices</h2>
              <Link href="/en/raahedad/hozh-ha/" className="sec-side text-link">
                All six practice areas
              </Link>
            </div>
            <HozehBlocks />
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">02</span>
              <h2>The article our work starts from</h2>
            </div>
            <Reveal>
              <figure className="ayat ayat-single">
                <blockquote>{ayatHome.text}</blockquote>
                <cite>— {ayatHome.cite}</cite>
                <p className="ayat-note">{ayatHome.note}</p>
              </figure>
            </Reveal>
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">03</span>
              <h2>The institute's lawyers</h2>
              <Link href="/en/raahedad/vokala/" className="sec-side text-link">
                Full directory with licence numbers
              </Link>
            </div>
            <p className="lead" style={{ marginBottom: 22 }}>
              {vokala.length} lawyers across six practice areas; the three most senior, in brief:
            </p>
            {[...vokala]
              .sort((a, b) => b.exp - a.exp)
              .slice(0, 3)
              .map((v) => (
                <div key={v.name} className="mini-row">
                  <span className="mr-name">{v.name}</span>
                  <span className="mr-field">{v.field}</span>
                  <span className="mr-exp">{v.exp} years of experience</span>
                </div>
              ))}
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">04</span>
              <h2>Latest notes</h2>
              <Link href="/en/raahedad/maqalat/" className="sec-side text-link">
                All notes
              </Link>
            </div>
            {maqalat.slice(0, 2).map((m) =>
              m.href ? (
                <Link key={m.id} href={m.href} className="art-row">
                  <span className="art-date">{m.date}</span>
                  <span className="art-body">
                    <span className="art-title">{m.title}</span>
                    <span className="art-sum">{m.summary}</span>
                  </span>
                  <span className="art-tag">{m.hozeh}</span>
                </Link>
              ) : (
                <div key={m.id} className="art-row">
                  <span className="art-date">{m.date}</span>
                  <span className="art-body">
                    <span className="art-title">{m.title}</span>
                    <span className="art-sum">{m.summary}</span>
                  </span>
                  <span className="art-tag">{m.hozeh}</span>
                </div>
              ),
            )}
          </div>
        </section>

        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>To begin, book a first meeting</h2>
              <p>Forty-five minutes, with a written estimate of your case-package cost — before any decision.</p>
            </div>
            <Link href="/en/raahedad/moshavere/" className="btn btn-solid">
              Book the first meeting
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
