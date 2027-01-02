import type { Metadata } from "next";
import Link from "next/link";
import { Accordion, Reveal } from "@/lib/ui";
import { careFaq, pageMetaMap, servicePrices, servicesIntro } from "@/sites/zarrineh/content.en";
import { SiteFooter, SiteNav } from "@/sites/zarrineh/components.en";

export const metadata: Metadata = pageMetaMap.services;

export default function ServicesPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <h1>{servicesIntro.title}</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            {servicesIntro.lead}
          </p>
        </div>

        {/* Base price table */}
        <section style={{ borderTop: "none" }}>
          <div className="u-container">
            <div className="sec-head">
              <h2>Base rates for services</h2>
            </div>
            <Reveal>
              <table className="price-table" aria-label="Base service prices of the workshop">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Detail</th>
                    <th>Base price</th>
                  </tr>
                </thead>
                <tbody>
                  {servicePrices.map((s) => (
                    <tr key={s.name}>
                      <td>{s.name}</td>
                      <td>{s.note}</td>
                      <td>{s.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Reveal>
            <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 14 }}>
              Prices are for 2025–26 and are updated with the day's gold rate and the making-charge
              tariff. While the work is in progress your piece stays with us, insured.
            </p>
          </div>
        </section>

        {/* Appraisal */}
        <section>
          <div className="u-container two-col">
            <Reveal>
              <h2>Appraisal & dossier</h2>
              <p style={{ color: "var(--muted)", marginTop: 12 }}>
                For old family pieces, the appraisal is done with precision weighing and a karat
                test, and at the end we issue the certified dossier: weight, karat, the type of
                stone and a photograph of the piece.
              </p>
              <p style={{ color: "var(--muted)", marginTop: 10 }}>
                If you plan to sell or insure the piece, this same dossier is what the appraiser
                and the insurance company will work from.
              </p>
              <Link href="/en/zarrineh/contact/" className="btn btn-line" style={{ marginTop: 18 }}>
                Book an appraisal
              </Link>
            </Reveal>
            <Reveal delay={80}>
              <h2>Care</h2>
              <div style={{ marginTop: 12 }}>
                <Accordion
                  items={careFaq.map((f) => ({
                    id: f.id,
                    title: f.title,
                    content: <p className="acc-panel">{f.body}</p>,
                  }))}
                />
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
