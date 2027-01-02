import type { Metadata } from "next";
import { Tabs } from "@/lib/ui";
import { feeTable, pageMetaMap, services } from "@/sites/haft-aseman/content.en";
import { SiteFooter, SiteNav } from "@/sites/haft-aseman/components.en";

export const metadata: Metadata = pageMetaMap.services;

export default function KhadamatEnPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <p className="kick">Services</p>
          <h1>Four services, four documented processes</h1>
          <p className="lead" style={{ marginTop: 10 }}>
            For every service we put the steps and the fee in writing up front. We take no upfront payments; you
            pay only after a deal is registered or a contract is signed.
          </p>
        </div>

        <section className="u-container sec-tight">
          <Tabs
            label="Haft Aseman services"
            listClass="tabs-list"
            tabClass="tab-btn"
            panelClass="svc-panel"
            items={services.map((s) => ({
              id: s.id,
              label: s.title,
              content: (
                <div>
                  <p style={{ color: "var(--muted)", fontSize: 15 }}>{s.intro}</p>
                  <div className="steps">
                    {s.steps.map((st, j) => (
                      <div key={st.t} className="step">
                        <p className="step-num">{j + 1}</p>
                        <h4>{st.t}</h4>
                        <p>{st.d}</p>
                      </div>
                    ))}
                  </div>
                  <div className="ok-note" style={{ marginTop: 20 }}>
                    <p>{s.note}</p>
                  </div>
                </div>
              ),
            }))}
          />
        </section>

        <section className="u-container sec-tight" style={{ paddingBottom: 64 }}>
          <div className="sec-head">
            <div>
              <p className="kick">Fees</p>
              <h2>A transparent fee table</h2>
            </div>
          </div>
          <table className="fee-table">
            <tbody>
              {feeTable.map(([k, v]) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="form-hint" style={{ marginTop: 10 }}>
            The valuation fee is not tied to any deal; if our valuation is what the deal ends up based on, its
            amount is deducted from the sales commission.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
