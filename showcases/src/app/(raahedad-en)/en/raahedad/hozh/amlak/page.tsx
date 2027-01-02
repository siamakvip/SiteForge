import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { ayatAmlak, checklist, pageMetaMap, rodd } from "@/sites/raahedad/content.en";
import { SiteFooter, SiteNav } from "@/sites/raahedad/components.en";

export const metadata: Metadata = pageMetaMap.amlak;

export default function AmlakPage() {
  return (
    <>
      <SiteNav />
      <main id="rd-main">
        <div className="u-container page-head">
          <p className="kicker">
            <b>Area 01</b>
            <span>A core focus of the institute</span>
          </p>
          <h1>Real Estate &amp; Deed Registration</h1>
          <p className="lead">
            From deed review before a transaction to enforcement of a judgment; most matters in this
            practice begin with a deed-review meeting, not with a lawsuit.
          </p>
        </div>

        <section style={{ borderTop: 0, paddingTop: "clamp(20px,3vw,36px)" }}>
          <div className="u-container">
            <Reveal>
              <article className="hblock">
                <figure className="hb-media">
                  <img
                    src="/img/raahedad/city-mlk.webp"
                    alt="A city view of Tehran's residential blocks on a bright day"
                    width={900}
                    height={514}
                    loading="lazy"
                  />
                  <figcaption>Residential property in Tehran, within the current caseload of the real-estate practice</figcaption>
                </figure>
                <div>
                  <p>
                    A property dispute usually starts late and ends late; the deed cannot be changed, but
                    before signing you can know exactly what is in it. That is why a large share of this
                    practice is the review of deeds and registered entries: releases, mortgages,
                    appurtenances and permitted use.
                  </p>
                  <p>
                    If a dispute has already taken shape, we advance the route with a written estimate:
                    from a possession-restitution claim to a common-charge dispute or a construction
                    partnership. At every stage you know where you are on the route and what cost lies
                    ahead.
                  </p>
                  <ul className="hb-services">
                    <li>
                      <span>1</span>
                      <span>Reviewing the deed and its registered entries before the transaction</span>
                    </li>
                    <li>
                      <span>2</span>
                      <span>Drafting preliminary sale agreements and construction-partnership contracts</span>
                    </li>
                    <li>
                      <span>3</span>
                      <span>Possession-restitution claims and disputes over common charges</span>
                    </li>
                    <li>
                      <span>4</span>
                      <span>Business goodwill and leases of commercial premises</span>
                    </li>
                  </ul>
                  <div style={{ marginTop: 18 }}>
                    <Link href="/en/raahedad/moshavere/" className="btn btn-line">
                      Deed review before you buy
                    </Link>
                  </div>
                </div>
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
              {ayatAmlak.map((a) => (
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
              <h2>{checklist.amlak.title}</h2>
            </div>
            <ul className="checklist">
              {checklist.amlak.items.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>You have a deed to review</h2>
              <p>Book the first meeting and bring the deed and the first page of the title booklet.</p>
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
