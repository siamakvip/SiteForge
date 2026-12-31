import type { Metadata } from "next";
import { Accordion } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { brand, contactPage, pageMetaMap, sizeCharts } from "@/sites/avijeh/content";
import { SiteNav, SiteFooter, ContactForm } from "@/sites/avijeh/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  ...pageMetaMap.contact,
  lang: "fa",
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
                <dt>نشانی آتلیه</dt>
                <dd>{brand.address}</dd>
                <dt>تلفن</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {brand.phone}
                </dd>
                <dt>ایمیل</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {brand.email}
                </dd>
                <dt>ساعات دیدار</dt>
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
            <h2>راهنمای سایز</h2>
          </div>
          <div className="pd-tables">
            <div>
              <h3 style={{ marginBottom: 12 }}>پالتو، پیراهن و بافت</h3>
              <SizeTable kind="letter" />
            </div>
            <div>
              <h3 style={{ marginBottom: 12 }}>شلوار</h3>
              <SizeTable kind="number" />
            </div>
          </div>
          <p className="table-note" style={{ marginTop: 6 }}>
            اگر میان دو سایز مانده‌اید، در پیام فرم بالا دور سینه و قد خود را بنویسید؛ پیش از ارسال، همان‌جا پاسخ می‌گوییم.
          </p>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>مرجوعی، تعویض و نگهداری</h2>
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
