import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { SiteFooter, SiteNav } from "@/sites/nazari/components";
import { about, book, exhibitions, exhibitionsNote, pageMetaMap } from "@/sites/nazari/content";

export const metadata: Metadata = pageMetaMap.about;

export default function AboutPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container about-grid">
          <figure className="about-photo">
            <img
              src={about.portrait.src}
              alt={about.portrait.alt}
              loading="lazy"
              width={1152}
              height={864}
            />
            <figcaption>
              <span>{about.portrait.caption}</span>
              <span>{about.portrait.cam}</span>
            </figcaption>
          </figure>
          <div className="about-body">
            <h1>Sohrab Nazari</h1>
            <p className="lead" style={{ marginTop: 16, marginBottom: 22 }}>
              {about.lead}
            </p>
            {about.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
            <div className="cta-row" style={{ marginTop: 26 }}>
              <Link href="/nazari/series/" className="btn">
                Series
              </Link>
              <Link href="/nazari/contact/" className="btn">
                Contact
              </Link>
            </div>
          </div>
        </section>

        <section className="u-container sec">
          <div className="sec-head">
            <h2>Exhibitions</h2>
          </div>
          <Reveal>
            <div className="exh">
              {exhibitions.map((e) => (
                <div key={`${e.year}-${e.title}-${e.city}`} className="exh-row">
                  <div className="exh-year">{e.year}</div>
                  <div>
                    <p className="exh-title">
                      <em>{e.title}</em>
                    </p>
                    <p className="exh-venue">
                      {e.venue}, {e.city}
                    </p>
                  </div>
                  <div className="exh-kind">{e.kind}</div>
                </div>
              ))}
            </div>
            <p className="fine" style={{ marginTop: 12 }}>
              {exhibitionsNote}
            </p>
            <p style={{ marginTop: 26 }}>
              <em>{book.title}</em> — {book.format}. {book.status}
            </p>
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
