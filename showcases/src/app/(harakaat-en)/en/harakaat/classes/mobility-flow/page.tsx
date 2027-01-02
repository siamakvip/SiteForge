import type { Metadata } from "next";
import Link from "next/link";
import { classDetails, pageMetaMap } from "@/sites/harakaat/content.en";
import { SiteFooter, SiteNav } from "@/sites/harakaat/components.en";

export const metadata: Metadata = pageMetaMap.mobilityFlow;

export default function MobilityFlowPage() {
  const d = classDetails["mobility-flow"];
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container no-line">
          <h1>{d.name}</h1>
          <div className="badges">
            {d.badges.map((b, i) => (
              <span key={b} className={i === 0 ? "badge badge-hot" : "badge"}>
                {b}
              </span>
            ))}
          </div>
          <p className="lead" style={{ marginTop: 18 }}>
            {d.lead}
          </p>
        </section>

        <section className="u-container no-line">
          <div className="sec-head">
            <h2>The minute-by-minute session</h2>
          </div>
          <div className="tbl-wrap">
            <table className="mtable">
              <thead>
                <tr>
                  <th scope="col">Minute</th>
                  <th scope="col">Block</th>
                  <th scope="col">What we do</th>
                </tr>
              </thead>
              <tbody>
                {d.blocks.map((b) => (
                  <tr key={b.time}>
                    <td className="mt">{b.time}</td>
                    <td className="mb">{b.title}</td>
                    <td>{b.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="tbl-note">{d.daysNote}</p>
        </section>

        <section className="u-container">
          <div className="splits">
            <figure className="fig">
              <img
                src={d.image.src}
                alt={d.image.alt}
                loading="lazy"
                width={900}
                height={675}
              />
              <figcaption>{d.image.caption}</figcaption>
            </figure>
            <div>
              <h3 className="minilist-title">Who this class is for</h3>
              <ul className="minilist">
                {d.who.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
              <h3 className="minilist-title" style={{ marginTop: 28 }}>
                What to bring
              </h3>
              <ul className="minilist">
                {d.bring.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="u-container">
          <blockquote className="coach-quote">
            &ldquo;{d.coachNote}&rdquo;
            <cite>— {d.coach}, class coach</cite>
          </blockquote>
        </section>

        <section className="cta-band">
          <div className="u-container">
            <h2>Book a Mobility Flow slot</h2>
            <div className="hero-cta">
              <Link href="/en/harakaat/schedule/" className="btn btn-solid">
                See the days it runs
              </Link>
              <Link href="/en/harakaat/classes/" className="btn btn-line">
                Back to classes
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
