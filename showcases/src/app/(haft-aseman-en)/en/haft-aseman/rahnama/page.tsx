import type { Metadata } from "next";
import { Accordion } from "@/lib/ui";
import { buySteps, calcInfo, guideIntro, pageMetaMap, sideCosts } from "@/sites/haft-aseman/content.en";
import { MortgageCalc, SiteFooter, SiteNav } from "@/sites/haft-aseman/components.en";

export const metadata: Metadata = pageMetaMap.guide;

export default function RahnamaEnPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <p className="kick">{guideIntro.kick}</p>
          <h1>{guideIntro.title}</h1>
          <p className="lead" style={{ marginTop: 10 }}>
            {guideIntro.lead}
          </p>
        </div>

        <section className="u-container sec-tight">
          <div className="sec-head">
            <div>
              <p className="kick">Calculator</p>
              <h2>{calcInfo.title}</h2>
            </div>
          </div>
          <p className="lead">{calcInfo.lead}</p>
          <div style={{ marginTop: 24 }}>
            <MortgageCalc />
          </div>
          <p className="form-hint" style={{ marginTop: 14 }}>
            {calcInfo.note}
          </p>
        </section>

        <section className="u-container sec-tight">
          <div className="sec-head">
            <div>
              <p className="kick">Process</p>
              <h2>The buying steps, from budget to handover</h2>
            </div>
          </div>
          <Accordion
            items={buySteps.map((s, i) => ({
              id: `step-${i}`,
              title: (
                <>
                  <span className="acc-num">{i + 1}</span>
                  {s.t}
                </>
              ),
              content: <p>{s.d}</p>,
            }))}
            itemClass="acc-item"
            titleClass="acc-btn"
            panelClass="acc-panel"
            defaultOpen="step-0"
          />
        </section>

        <section className="u-container sec-tight" style={{ paddingBottom: 64 }}>
          <div className="sec-head">
            <div>
              <p className="kick">Costs</p>
              <h2>Side costs of a deal</h2>
            </div>
          </div>
          <table className="fee-table">
            <tbody>
              {sideCosts.map(([k, v]) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="form-hint" style={{ marginTop: 10 }}>
            These figures reflect District 23 of Tehran in winter 2025/26; before signing a preliminary
            agreement, get the current numbers from our documents specialist.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
