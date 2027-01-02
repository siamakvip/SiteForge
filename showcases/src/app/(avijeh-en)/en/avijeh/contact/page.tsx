import type { Metadata } from "next";
import { Accordion } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { brand, contactPage, pageMetaMap, sizeCharts } from "@/sites/avijeh/content.en";
import { SiteNav, SiteFooter, ContactForm } from "@/sites/avijeh/components.en";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  ...pageMetaMap.contact,
  lang: "en",
});

function SizeTable({ kind }: { kind: "letter" | "number" }) {
  const chart = sizeCharts[kind];
  return (
    <div>
      <table className="spec-table">
        <thead>
          <tr>
            {chart.cols.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {chart.rows.map((row) => (
            <tr key={row[0]}>
              {row.map((cell, i) => (
                <td key={i}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="table-note">{chart.note}</p>
    </div>
  );
}

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>{contactPage.head}</h1>
          <p className="lead" style={{ marginTop: 10 }}>
            {contactPage.lead}
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none", paddingTop: 0 }}>
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
                <dt>Atelier address</dt>
                <dd>{brand.address}</dd>
                <dt>Phone</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {brand.phone}
                </dd>
                <dt>Email</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {brand.email}
                </dd>
                <dt>Visiting hours</dt>
                <dd>{brand.hours}</dd>
              </dl>
              <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 20, maxWidth: "48ch" }}>
                {brand.visitNote}
              </p>
            </div>
            <ContactForm />
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>Size guide</h2>
          </div>
          <div className="pd-tables">
            <div>
              <h3 style={{ marginBottom: 12 }}>Coats, shirts & knits</h3>
              <SizeTable kind="letter" />
            </div>
            <div>
              <h3 style={{ marginBottom: 12 }}>Trousers</h3>
              <SizeTable kind="number" />
            </div>
          </div>
          <p className="table-note" style={{ marginTop: 6 }}>
            If you are between two sizes, write your chest and height in the form above; we will answer right there before anything ships.
          </p>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>Returns, exchanges & care</h2>
          </div>
          <Accordion
            items={contactPage.returns.map((r) => ({
              id: r.id,
              title: r.title,
              content: <p style={{ maxWidth: "62ch" }}>{r.content}</p>,
            }))}
            itemClass="acc-item"
            titleClass="acc-title"
            panelClass="acc-panel"
          />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
