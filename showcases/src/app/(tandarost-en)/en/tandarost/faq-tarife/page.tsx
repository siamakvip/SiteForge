import type { Metadata } from "next";
import Link from "next/link";
import { faq, pageMetaMap, tariff, tomanEn } from "@/sites/tandarost/content.en";
import { FaqSearch, SiteFooter, SiteNav } from "@/sites/tandarost/components.en";

export const metadata: Metadata = pageMetaMap.faq;

export default function FaqTarifePage() {
  return (
    <>
      <SiteNav />
      <main id="tnd-main">
        <section className="u-container" style={{ paddingBottom: 0 }}>
          <div className="sec-head">
            <span className="kicker">Transparency</span>
            <h1>Frequently asked questions and fees</h1>
            <p className="lead" style={{ marginTop: 12 }}>
              Everything that usually comes up before a first visit; if your question is not
              answered here, please call reception.
            </p>
          </div>
          <FaqSearch />
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>Service fees</h2>
          </div>
          <div className="tariff-meta">
            <span>{tariff.updated}</span>
            <span>Consultations: 450,000 to 980,000 Toman</span>
          </div>
          <table className="tariff">
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col">Fee</th>
                <th scope="col">Note</th>
              </tr>
            </thead>
            <tbody>
              {tariff.rows.map((row) => (
                <tr key={row.title}>
                  <td>{row.title}</td>
                  <td className="price-cell">{tomanEn(row.price)}</td>
                  <td className="note-cell">{row.note || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="tiny-note">{tariff.note}</p>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>Insurance &amp; payment</h2>
          </div>
          <ul className="sub-list" style={{ maxWidth: 760 }}>
            {tariff.insurance.map((line) => (
              <li key={line.slice(0, 24)}>
                <p>{line}</p>
              </li>
            ))}
          </ul>
          <div style={{ display: "flex", gap: 12, marginTop: 24, flexWrap: "wrap" }}>
            <Link href="/en/tandarost/nobat/" className="btn btn-solid">
              Book an appointment
            </Link>
            <Link href="/en/tandarost/contact/" className="btn btn-line">
              Ask reception
            </Link>
          </div>
          <p className="tiny-note">
            This page gathers {faq.length} questions across five groups.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
