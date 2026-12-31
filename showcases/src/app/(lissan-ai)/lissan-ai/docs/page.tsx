import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { docs, pageMetaMap } from "@/sites/lissan-ai/content";
import { CodeBlock, SiteFooter, SiteNav } from "@/sites/lissan-ai/components";

export const metadata: Metadata = pageMeta({
  site: "Lissan AI",
  ...pageMetaMap.docs,
  lang: "en",
});

/* Hand-drawn pipeline diagram: hairline boxes, mono labels, one accent path. */
function PipelineDiagram() {
  const box = { y: 88, h: 44, fill: "var(--surface)", stroke: "var(--line-strong)", rx: 6 };
  const label = { fill: "var(--ink)", fontSize: 12, textAnchor: "middle" as const };
  const small = { fill: "var(--muted)", fontSize: 10.5, textAnchor: "middle" as const };
  const boxes: Array<{ x: number; w: number; t: string }> = [
    { x: 12, w: 112, t: "documents" },
    { x: 164, w: 92, t: "ingest" },
    { x: 296, w: 84, t: "index" },
    { x: 420, w: 100, t: "retrieve" },
    { x: 560, w: 108, t: "reader" },
  ];
  const flowLabels = ["chunks + embeds", "top-k passages", "passages + question"];
  return (
    <svg viewBox="0 0 720 240" role="img" aria-label="Pipeline diagram: documents are ingested and indexed; retrieval passes passages and the question to the reader, which writes an answer with citations that trace back to the index.">
      <title>{docs.diagramCaption}</title>
      {/* question in */}
      <line x1={470} y1={34} x2={470} y2={82} stroke="var(--line-strong)" strokeWidth={1} />
      <text x={470} y={26} {...small}>
        question
      </text>
      {/* arrows between boxes */}
      {[0, 1, 2, 3].map((i) => {
        const a = boxes[i];
        const b = boxes[i + 1];
        return (
          <g key={i}>
            <line
              x1={a.x + a.w + 4}
              y1={110}
              x2={b.x - 10}
              y2={110}
              stroke="var(--line-strong)"
              strokeWidth={1}
            />
            <path
              d={`M ${b.x - 4} 110 l -7 -3.5 v 7 z`}
              fill="var(--line-strong)"
            />
            {i < 3 ? (
              <text x={(a.x + a.w + b.x) / 2} y={78} {...small}>
                {flowLabels[i]}
              </text>
            ) : null}
          </g>
        );
      })}
      {/* boxes */}
      {boxes.map((b) => (
        <g key={b.t}>
          <rect x={b.x} y={box.y} width={b.w} height={box.h} fill={box.fill} stroke={box.stroke} rx={box.rx} />
          <text x={b.x + b.w / 2} y={110} {...label}>
            {b.t}
          </text>
        </g>
      ))}
      {/* answer out */}
      <line x1={614} y1={132} x2={614} y2={168} stroke="var(--line-strong)" strokeWidth={1} />
      <path d="M 614 174 l -3.5 -7 h 7 z" fill="var(--line-strong)" />
      <rect x={506} y={174} width={216} height={44} fill="var(--surface)" stroke="var(--accent)" rx={6} />
      <text x={614} y={200} {...label}>
        answer + citations
      </text>
      {/* citations trace back to index (accent, dashed) */}
      <path
        d="M 338 132 V 214 H 500"
        fill="none"
        stroke="var(--accent)"
        strokeWidth={1}
        strokeDasharray="4 4"
      />
      <path d="M 506 214 l -7 -3.5 v 7 z" fill="var(--accent)" />
      <text x={348} y={228} fontSize={10.5} fill="var(--accent)" textAnchor="start">
        citations trace back to passages
      </text>
    </svg>
  );
}

export default function DocsPage() {
  return (
    <>
      <SiteNav active="docs" />
      <main>
        <header className="u-container" style={{ paddingTop: "clamp(40px, 6vw, 72px)" }}>
          <div className="doc-body">
            <h1>Documentation</h1>
            <p className="lead" style={{ marginTop: 14 }}>
              {docs.lead}
            </p>
          </div>
        </header>

        <section className="u-container first">
          <div className="doc-body">
            <figure className="docs-figure">
              <PipelineDiagram />
              <figcaption>{docs.diagramCaption}</figcaption>
            </figure>
          </div>
        </section>

        <section className="u-container">
          <div className="doc-body doc-sec">
            <h2>{docs.quickstart.title}</h2>
            <p>{docs.quickstart.text}</p>
            <CodeBlock title={docs.quickstart.title} lang={docs.quickstart.lang} code={docs.quickstart.code} />
          </div>

          <div className="doc-body doc-sec">
            <h2>{docs.streaming.title}</h2>
            <p>{docs.streaming.text}</p>
            <CodeBlock title={docs.streaming.title} lang={docs.streaming.lang} code={docs.streaming.code} />
          </div>

          <div className="doc-body doc-sec">
            <h2>{docs.rest.title}</h2>
            <p>{docs.rest.text}</p>
            <CodeBlock title={docs.rest.title} lang={docs.rest.lang} code={docs.rest.code} />
          </div>

          <div className="doc-body doc-sec">
            <h2>{docs.auth.title}</h2>
            <p>{docs.auth.text}</p>
          </div>
        </section>

        <section className="u-container">
          <div className="doc-body doc-sec">
            <h2>{docs.limits.title}</h2>
            <p>{docs.limits.note}</p>
            <div className="table-scroll">
              <table className="big-table">
                <thead>
                  <tr>
                    {docs.limits.head.map((h) => (
                      <th key={h} scope="col">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {docs.limits.rows.map((row) => (
                    <tr key={row[0]}>
                      <th scope="row">{row[0]}</th>
                      <td>{row[1]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
