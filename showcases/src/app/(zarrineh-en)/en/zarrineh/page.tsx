import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { facts, hero, pageMetaMap, passportSection, quote } from "@/sites/zarrineh/content.en";
import { HomeCollectionPreview, SiteFooter, SiteNav } from "@/sites/zarrineh/components.en";

export const metadata: Metadata = pageMetaMap.home;

export default function HomePage() {
  return (
    <>
      <SiteNav />
      <main>
        {/* Macro hero, centered */}
        <div className="u-container hero">
          <p className="kicker">{hero.kicker}</p>
          <h1>{hero.title}</h1>
          <p className="lead">{hero.lead}</p>
          <figure className="hero-frame">
            <img src={hero.image.src} alt={hero.image.alt} width={1344} height={768} />
          </figure>
          <p className="hero-cap">{hero.caption}</p>
          <div className="hero-meta">
            {hero.meta.map((m) => (
              <span key={m}>{m}</span>
            ))}
          </div>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 30, flexWrap: "wrap" }}>
            <Link href="/en/zarrineh/collections/" className="btn btn-solid">
              View the collections
            </Link>
            <Link href="/en/zarrineh/atelier/" className="btn btn-line">
              Bespoke design
            </Link>
          </div>
        </div>

        {/* Certified dossier */}
        <section>
          <div className="u-container two-col">
            <Reveal>
              <h2>{passportSection.title}</h2>
              {passportSection.text.map((t, i) => (
                <p key={i} style={{ color: i === 0 ? "var(--ink)" : "var(--muted)", marginTop: 12 }}>
                  {t}
                </p>
              ))}
              <Link
                href={passportSection.link.href}
                style={{ color: "var(--accent)", fontSize: 14, display: "inline-block", marginTop: 18 }}
              >
                {passportSection.link.label} →
              </Link>
            </Reveal>
            <Reveal delay={80}>
              <table className="spec-table" aria-label="Sample certified dossier">
                <tbody>
                  <tr>
                    <td colSpan={2} className="spec-title">
                      Sample — the Ava Ring
                    </td>
                  </tr>
                  <tr>
                    <td>Weight</td>
                    <td>4.85 g</td>
                  </tr>
                  <tr>
                    <td>Karat</td>
                    <td>18K</td>
                  </tr>
                  <tr>
                    <td>Gemstone</td>
                    <td>Brilliant-cut diamond, 0.21 ct</td>
                  </tr>
                  <tr>
                    <td>Serial number</td>
                    <td dir="ltr">ZR-1404-0217</td>
                  </tr>
                </tbody>
              </table>
            </Reveal>
          </div>
        </section>

        {/* Horizontal collection rows */}
        <section>
          <div className="u-container">
            <div className="sec-head">
              <h2>In the showcase this week</h2>
              <p>Drag left and right with a finger; each piece shows its weight and karat.</p>
            </div>
            <HomeCollectionPreview />
          </div>
        </section>

        <section className="quote">
          <div className="u-container">
            <Reveal>
              <blockquote>
                {quote.text}
                <cite>— {quote.cite}</cite>
              </blockquote>
            </Reveal>
          </div>
        </section>

        <section>
          <div className="u-container facts">
            {facts.map((f) => (
              <Reveal key={f.num}>
                <div className="fact">
                  <b>{f.num}</b>
                  <span>{f.label}</span>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
