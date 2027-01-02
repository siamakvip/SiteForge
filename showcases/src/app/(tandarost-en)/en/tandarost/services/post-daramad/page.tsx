import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap, skinPage, tomanEn } from "@/sites/tandarost/content.en";
import { SiteFooter, SiteNav } from "@/sites/tandarost/components.en";

export const metadata: Metadata = pageMetaMap.skin;

export default function PostDaramadPage() {
  return (
    <>
      <SiteNav />
      <main id="tnd-main">
        <section className="u-container" style={{ paddingBottom: 0 }}>
          <div className="sec-head">
            <span className="kicker">Dermatology</span>
            <h1>{skinPage.title}</h1>
            <p className="lead" style={{ marginTop: 12 }}>
              {skinPage.lead}
            </p>
          </div>
        </section>

        <section className="u-container" style={{ paddingTop: 28 }}>
          <div className="spec-split">
            <ul className="sub-list">
              {skinPage.items.map((it) => (
                <li key={it.title}>
                  <h3>{it.title}</h3>
                  <p>{it.text}</p>
                </li>
              ))}
            </ul>
            <figure className="content-figure">
              <img src={skinPage.image.src} alt={skinPage.image.alt} width={1152} height={864} loading="lazy" />
              <figcaption>{skinPage.caption}</figcaption>
            </figure>
          </div>
        </section>

        <section className="u-container">
          <div className="warn">
            <h3>{skinPage.warn.title}</h3>
            <ul>
              {skinPage.warn.lines.map((l) => (
                <li key={l.slice(0, 24)}>{l}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>Fees</h2>
          </div>
          <div className="tariff-meta">
            <span>Consultation and review fees of the dermatology service</span>
          </div>
          <table className="tariff">
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col">Fee</th>
              </tr>
            </thead>
            <tbody>
              {skinPage.pricing.map((row) => (
                <tr key={row.label}>
                  <td>{row.label}</td>
                  <td className="price-cell">{tomanEn(row.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="tiny-note" style={{ maxWidth: "72ch" }}>
            {skinPage.pricingNote}
          </p>
        </section>

        <section className="u-container">
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link href="/en/tandarost/nobat/" className="btn btn-solid">
              Book the dermatology service
            </Link>
            <Link href="/en/tandarost/faq-tarife/" className="btn btn-line">
              Laser and fee questions
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
