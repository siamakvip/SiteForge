import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { RiskNote, SiteFooter, SiteNav } from "@/sites/sarmaye-negar/components.en";
import {
  brand,
  feeModel,
  hero,
  pageMetaMap,
  pointsOf,
  reports,
  services,
} from "@/sites/sarmaye-negar/content.en";

export const metadata: Metadata = {
  title: pageMetaMap.home.title,
  description: pageMetaMap.home.description,
  openGraph: {
    title: pageMetaMap.home.title,
    description: pageMetaMap.home.description,
    locale: "en_US",
    type: "website",
  },
};

/* Hero chart: the conceptual path of a hypothetical capital — nominal vs real */
const NOMINAL = [100, 125, 156, 195, 244, 305, 382, 477, 596, 745, 931];
const REAL = [100, 95, 90, 85, 80, 76, 72, 68, 65, 61, 58];
const HW = 560;
const HH = 300;
const HPAD = { t: 18, b: 36, s: 46, e: 14 };
const HB = { min: 50, max: 950 };
const nominalPts = pointsOf(NOMINAL, HW, HH, HPAD, HB);
const realPts = pointsOf(REAL, HW, HH, HPAD, HB);
const hy = (v: number) => HPAD.t + (1 - (v - HB.min) / (HB.max - HB.min)) * (HH - HPAD.t - HPAD.b);
const hx = (i: number) => HPAD.s + (i / (NOMINAL.length - 1)) * (HW - HPAD.s - HPAD.e);

function HeroChart() {
  return (
    <figure className="chart-panel">
      <div className="chart-panel-head">
        <h2>{hero.chart.title}</h2>
        <span className="chart-tag">Schematic</span>
      </div>
      <svg viewBox={`0 0 ${HW} ${HH}`} role="img" aria-label="Conceptual chart of nominal and real returns diverging over ten years">
        {[950, 550, 150].map((v) => (
          <g key={v}>
            <line x1={HPAD.s} x2={HW - HPAD.e} y1={hy(v)} y2={hy(v)} stroke="var(--line-soft)" strokeWidth="1" />
            <text x={HPAD.s - 8} y={hy(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">
              {v}
            </text>
          </g>
        ))}
        <line x1={HPAD.s} x2={HW - HPAD.e} y1={hy(100)} y2={hy(100)} stroke="var(--accent)" strokeWidth="1" strokeDasharray="2 4" />
        <polyline points={nominalPts} fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
        <polyline points={realPts} fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray="6 5" strokeLinejoin="round" />
        <circle cx={hx(10)} cy={hy(NOMINAL[10])} r="3.5" fill="var(--ink)" />
        <circle cx={hx(10)} cy={hy(REAL[10])} r="3.5" fill="var(--accent)" />
        {[0, 5, 10].map((i) => (
          <text key={i} x={hx(i)} y={HH - 12} textAnchor="middle" fontSize="11" fill="var(--muted)">
            Year {i}
          </text>
        ))}
      </svg>
      <div className="chart-legend">
        <span>
          <i aria-hidden="true" />
          {hero.chart.legend[0]}
        </span>
        <span>
          <i className="alt" aria-hidden="true" />
          {hero.chart.legend[1]}
        </span>
      </div>
      <figcaption className="chart-panel-foot">
        {hero.chart.caption} {hero.chart.note}
      </figcaption>
    </figure>
  );
}

export default function HomePage() {
  const linked = reports.filter((r) => r.slug).slice(0, 2);
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container hero">
          <div className="hero-copy">
            <span className="kicker">{hero.kicker}</span>
            <h1>
              {hero.title[0]}
              <br />
              {hero.title[1]}
            </h1>
            <p className="lead">{hero.lead}</p>
            <div className="hero-meta">
              {hero.meta.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
            <div className="hero-actions">
              <Link href="/en/sarmaye-negar/khadamat/" className="btn btn-solid">
                See the services and the scope of work
              </Link>
              <Link href="/en/sarmaye-negar/mohasebe/" className="btn btn-line">
                The Calm Calculator
              </Link>
            </div>
          </div>
          <HeroChart />
        </div>

        <div className="risk-band">
          <div className="u-container" style={{ padding: "18px 0" }}>
            <RiskNote />
          </div>
        </div>

        <section className="no-line">
          <div className="u-container">
            <div className="sec-head">
              <h2>What we do</h2>
              <Link href="/en/sarmaye-negar/khadamat/" className="sec-link">
                Services with clear boundaries
              </Link>
            </div>
            <div className="svc-grid">
              {services.map((s, i) => (
                <Reveal key={s.slug} delay={i * 60}>
                  <div className="svc">
                    <span className="num">{s.num}</span>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <p style={{ marginTop: 26, color: "var(--muted)", fontSize: 14 }}>
              The fee model is simple: {feeModel.lines[1]}
            </p>
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <h2>The quarterly report “{brand.reportName}”</h2>
              <Link href="/en/sarmaye-negar/didgahha/" className="sec-link">
                The full report index
              </Link>
            </div>
            <div className="ledger">
              {linked.map((r) => (
                <Link key={r.no} href={`/en/sarmaye-negar/didgahha/${r.slug}/`} className="lrow">
                  <span className="lrow-no">{r.no}</span>
                  <span>
                    <span className="lrow-title">{r.title}</span>
                    <span className="lrow-lead">{r.lead}</span>
                  </span>
                  <span className="lrow-topic">{r.topic}</span>
                  <span className="lrow-meta">
                    {r.quarter}
                    <br />
                    {r.minutes}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <h2>{brand.toolName}</h2>
              <Link href="/en/sarmaye-negar/mohasebe/" className="sec-link">
                Open the calculator
              </Link>
            </div>
            <div className="duo">
              <div>
                <p style={{ marginBottom: 14 }}>
                  A public tool for seeing the effect of compound growth with your own numbers: an
                  initial capital, a monthly deposit, one assumed annual rate and a time horizon.
                  The output is a year-by-year table and a calm chart — with open assumptions and
                  no sign-up form of any kind.
                </p>
                <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 20 }}>
                  The calculator runs on the same formulas as the report appendices; no number on
                  this site has two methods.
                </p>
                <Link href="/en/sarmaye-negar/mohasebe/" className="btn btn-solid">
                  Calculate with my numbers
                </Link>
              </div>
              <RiskNote warn title="An assumption, not a guarantee" text="You assume the rate inside the calculator; the output marks the boundary of planning, not a forecast of the result." />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
