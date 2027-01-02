import type { Metadata } from "next";
import Link from "next/link";
import { checkup, pageMetaMap, tomanEn } from "@/sites/tandarost/content.en";
import { SiteFooter, SiteNav } from "@/sites/tandarost/components.en";

export const metadata: Metadata = pageMetaMap.checkup;

export default function CheckupPage() {
  return (
    <>
      <SiteNav />
      <main id="tnd-main">
        <section className="u-container" style={{ paddingBottom: 0 }}>
          <div className="sec-head">
            <span className="kicker">Laboratory</span>
            <h1>{checkup.title}</h1>
            <p className="lead" style={{ marginTop: 12 }}>
              {checkup.lead}
            </p>
          </div>
        </section>

        <section className="u-container" style={{ paddingTop: 28 }}>
          <div className="pkgs">
            {checkup.packages.map((p) => (
              <article key={p.name} className="pkg-card">
                <h3>{p.name}</h3>
                <p className="pkg-price">{tomanEn(p.price)}</p>
                <ul>
                  {p.items.map((item) => (
                    <li key={item}>
                      <span className="p-dot" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="pkg-fit">{p.suitable}</p>
                <Link href="/en/tandarost/nobat/" className="btn btn-solid">
                  Book a sampling slot
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="spec-split" style={{ alignItems: "center" }}>
            <figure className="content-figure">
              <img src={checkup.image.src} alt={checkup.image.alt} width={1152} height={864} loading="lazy" />
              <figcaption>{checkup.caption}</figcaption>
            </figure>
            <div>
              <h2>Practical notes</h2>
              <ul className="sub-list" style={{ marginTop: 10 }}>
                {checkup.notes.map((n) => (
                  <li key={n.slice(0, 24)}>
                    <p style={{ marginTop: 0 }}>{n}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="u-container">
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link href="/en/tandarost/nobat/" className="btn btn-solid">
              Book a laboratory appointment
            </Link>
            <Link href="/en/tandarost/faq-tarife/" className="btn btn-line">
              Fees and questions
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
