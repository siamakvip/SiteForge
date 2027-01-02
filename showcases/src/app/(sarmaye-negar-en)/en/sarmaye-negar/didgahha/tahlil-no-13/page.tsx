import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { RiskNote, SiteFooter, SiteNav } from "@/sites/sarmaye-negar/components.en";
import { article13, article14, brand, pageMetaMap, pointsOf } from "@/sites/sarmaye-negar/content.en";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: pageMetaMap.tahlil13.title,
  description: pageMetaMap.tahlil13.description,
  lang: "en",
});

/* Hand-built chart for issue 13: concentrated portfolio vs diversified portfolio, start = 100 */
const W = 660;
const H = 300;
const PAD = { t: 18, b: 36, s: 46, e: 14 };
const BOUNDS = { min: 90, max: 150 };
const concPts = pointsOf(article13.chart.a, W, H, PAD, BOUNDS);
const divPts = pointsOf(article13.chart.b, W, H, PAD, BOUNDS);
const yOf = (v: number) => PAD.t + (1 - (v - BOUNDS.min) / (BOUNDS.max - BOUNDS.min)) * (H - PAD.t - PAD.b);
const xOf = (i: number) => PAD.s + (i / (article13.chart.a.length - 1)) * (W - PAD.s - PAD.e);

export default function TahlilNo13Page() {
  const a = article13;
  return (
    <>
      <SiteNav />
      <main>
        <article className="u-container">
          <header className="article-head">
            <div className="article-meta">
              <span className="no">No. {a.report.no}</span>
              <span>{a.report.quarter}</span>
              <span>{a.report.minutes}</span>
              <span>Topic: {a.report.topic}</span>
            </div>
            <h1>{a.title}</h1>
            <p className="lead" style={{ marginTop: 14 }}>
              {a.lead}
            </p>
          </header>

          <div className="article-body" style={{ padding: "26px 0 clamp(40px,6vw,72px)" }}>
            <h2 className="sec-title">{a.one.heading}</h2>
            {a.one.paras.map((p, i) => (
              <p key={i}>{p}</p>
            ))}

            <table className="tbl">
              <thead>
                <tr>
                  {a.table.head.map((h, i) => (
                    <th key={h} scope="col" className={i > 0 ? "num" : undefined}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {a.table.rows.map((row) => (
                  <tr key={row[0]}>
                    {row.map((cell, j) => (
                      <td key={j} className={j > 0 ? "num" : undefined}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="tbl-note">{a.table.note}</p>

            <figure className="chart-fig">
              <svg
                viewBox={`0 0 ${W} ${H}`}
                role="img"
                aria-label="Chart of the value index of two hypothetical portfolios, concentrated and diversified, over six years"
              >
                {[150, 120, 90].map((v) => (
                  <g key={v}>
                    <line x1={PAD.s} x2={W - PAD.e} y1={yOf(v)} y2={yOf(v)} stroke="var(--line-soft)" strokeWidth="1" />
                    <text x={PAD.s - 8} y={yOf(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">
                      {v}
                    </text>
                  </g>
                ))}
                <line x1={PAD.s} x2={W - PAD.e} y1={yOf(100)} y2={yOf(100)} stroke="var(--line)" strokeWidth="1" strokeDasharray="2 4" />
                <polyline points={concPts} fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
                <polyline points={divPts} fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray="6 5" strokeLinejoin="round" />
                <circle cx={xOf(6)} cy={yOf(a.chart.a[6])} r="3.5" fill="var(--ink)" />
                <circle cx={xOf(6)} cy={yOf(a.chart.b[6])} r="3.5" fill="var(--accent)" />
                {a.chart.a.map((_, i) => (
                  <text key={i} x={xOf(i)} y={H - 12} textAnchor="middle" fontSize="11" fill="var(--muted)">
                    Year {i}
                  </text>
                ))}
              </svg>
              <div className="chart-legend">
                <span>
                  <i aria-hidden="true" />
                  {a.chart.legend[0]}
                </span>
                <span>
                  <i className="alt" aria-hidden="true" />
                  {a.chart.legend[1]}
                </span>
              </div>
              <figcaption>
                {a.chart.title} — {a.chart.caption}
              </figcaption>
            </figure>

            <h2 className="sec-title">{a.two.heading}</h2>
            {a.two.paras.map((p, i) => (
              <p key={i}>{p}</p>
            ))}

            <h2 className="sec-title">{a.three.heading}</h2>
            {a.three.paras.map((p, i) => (
              <p key={i}>{p}</p>
            ))}

            <div style={{ margin: "30px 0" }}>
              <RiskNote />
            </div>

            <nav className="article-nav" aria-label="Neighboring reports">
              <Link href="/en/sarmaye-negar/didgahha/tahlil-no-14/">
                Next issue
                <b>{article14.report.title}</b>
              </Link>
              <Link href="/en/sarmaye-negar/didgahha/">
                Back
                <b>The Perspectives index</b>
              </Link>
            </nav>
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
