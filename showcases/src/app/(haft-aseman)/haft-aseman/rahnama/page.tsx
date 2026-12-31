import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { Accordion } from "@/lib/ui";
import { toFa } from "@/lib/fa";
import { brand, buySteps, calcInfo, guideIntro, sideCosts } from "@/sites/haft-aseman/content";
import { MortgageCalc, SiteFooter, SiteNav } from "@/sites/haft-aseman/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: "راهنمای خرید",
  description:
    "مراحل خرید ملک در تهران، هزینه‌های جانبی معامله و محاسبه‌گر اقساط وام با نرخ فرضی ۲۳٪ و چارت ماندهٔ بدهی.",
  lang: "fa",
});

export default function RahnamaPage() {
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
              <p className="kick">محاسبه‌گر</p>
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
              <p className="kick">فرآیند</p>
              <h2>مراحل خرید، از بودجه تا تحویل</h2>
            </div>
          </div>
          <Accordion
            items={buySteps.map((s, i) => ({
              id: `step-${i}`,
              title: (
                <>
                  <span className="acc-num">{toFa(i + 1)}</span>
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
              <p className="kick">هزینه‌ها</p>
              <h2>هزینه‌های جانبی معامله</h2>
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
            مبنای این اعداد بخش ۲۳ تهران در زمستان ۱۴۰۴ است؛ پیش از قولنامه، عدد روز را از کارشناس اسناد ما
            بگیرید.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
