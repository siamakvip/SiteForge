import type { Metadata } from "next";
import { Reveal } from "@/lib/ui";
import { feeTable, pageMetaMap, services } from "@/sites/arian-motors/content.en";
import { CarSvg, SiteFooter, SiteNav } from "@/sites/arian-motors/components.en";

export const metadata: Metadata = pageMetaMap.khadamat;

export default function KhadamatPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 28px" }}>
          <p className="eyebrow">Arian Motors services</p>
          <h1>Sales, importing, insurance and inspection</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Four core services, each with a written fee. None of them is ever blended into the car's
            price on the final invoice.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="svc-grid">
            {services.map((s, i) => (
              <Reveal key={s.title} delay={i * 50}>
                <div className="svc">
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                  <p className="fee">{s.fee}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>Service fee table</h2>
          </div>
          <table className="fee-table">
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col">Description</th>
                <th scope="col">Fee</th>
              </tr>
            </thead>
            <tbody>
              {feeTable.map(([svc, what, fee]) => (
                <tr key={svc}>
                  <td>{svc}</td>
                  <td>{what}</td>
                  <td>{fee}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 14 }}>
            Fees are reviewed every quarter and updated in this table. For imports, customs and freight
            are quoted separately and documented.
          </p>
        </section>

        <section className="u-container">
          <div className="car-svg-wrap">
            <div>
              <h2>The inspection bay comes before any price</h2>
              <p style={{ color: "var(--muted)", marginTop: 10 }}>
                Before a car goes on display it goes through a full pass on the gallery's inspection
                bay: paint-thickness gauge at 24 sensitive points, a 20 km road test and an ECU scan.
                The result is recorded on the 180-point test sheet and attached to the title; the
                complete report can be read at the gallery office.
              </p>
              <p style={{ color: "var(--muted)" }}>
                Items flagged as "needs attention" in a car's sheet are printed with a cost estimate,
                and we walk through them with the buyer before the negotiation — not after the deal.
              </p>
            </div>
            <CarSvg />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
