import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { ayatTejarib, checklist, pageMetaMap, rodd } from "@/sites/raahedad/content.en";
import { SiteFooter, SiteNav } from "@/sites/raahedad/components.en";

export const metadata: Metadata = pageMetaMap.tejarib;

export default function TejaribPage() {
  return (
    <>
      <SiteNav />
      <main id="rd-main">
        <div className="u-container page-head">
          <p className="kicker">
            <b>Area 02</b>
            <span>A core focus of the institute</span>
          </p>
          <h1>Commercial Contracts</h1>
          <p className="lead">
            A contract whose clauses carry no numbers turns into a renegotiation on the day of dispute;
            the work of this practice is writing documents that make the route of a dispute clear in
            advance.
          </p>
        </div>

        <section style={{ borderTop: 0, paddingTop: "clamp(20px,3vw,36px)" }}>
          <div className="u-container">
            <Reveal>
              <article className="hblock flip">
                <div>
                  <p>
                    Most commercial contracts work well until the day of delivery; the difference shows on
                    the day one party falls short of its obligation. On that day the only thing that
                    answers is the written text: the amount of damages, the notice period, the hearing
                    forum.
                  </p>
                  <p>
                    For that reason, a contract in this practice is always drafted with a technical annex
                    and a payment calendar; where useful, we also propose an arbitration clause so that
                    adjudication stays shorter than a court case.
                  </p>
                  <ul className="hb-services">
                    <li>
                      <span>1</span>
                      <span>Drafting sale, supply and agency agreements</span>
                    </li>
                    <li>
                      <span>2</span>
                      <span>Share transfers and shareholders' agreements</span>
                    </li>
                    <li>
                      <span>3</span>
                      <span>Commercial debt recovery and bounced-cheque proceedings</span>
                    </li>
                    <li>
                      <span>4</span>
                      <span>Mergers, restructuring and company liquidations</span>
                    </li>
                  </ul>
                  <div style={{ marginTop: 18 }}>
                    <Link href="/en/raahedad/moshavere/" className="btn btn-line">
                      Contract review before you sign
                    </Link>
                  </div>
                </div>
                <figure className="hb-media">
                  <img
                    src="/img/raahedad/archive.webp"
                    alt="An archive shelf of contract folders and legal documents"
                    width={900}
                    height={675}
                    loading="lazy"
                  />
                  <figcaption>The institute's contract archive, second floor</figcaption>
                </figure>
              </article>
            </Reveal>
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">01</span>
              <h2>Relevant provisions</h2>
            </div>
            <div className="ayat-wrap">
              {ayatTejarib.map((a) => (
                <figure key={a.cite} className="ayat">
                  <blockquote>{a.text}</blockquote>
                  <cite>— {a.cite}</cite>
                  <p className="ayat-note">{a.note}</p>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">02</span>
              <h2>How a case runs at Raah-e Dad</h2>
            </div>
            <ol className="rodd">
              {rodd.map((s) => (
                <li key={s.num}>
                  <span className="step-num">{s.num}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">03</span>
              <h2>{checklist.tejarib.title}</h2>
            </div>
            <ul className="checklist">
              {checklist.tejarib.items.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>You have a contract to review</h2>
              <p>Book the first meeting; we read the text and annexes — up to ten pages — free of charge.</p>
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
