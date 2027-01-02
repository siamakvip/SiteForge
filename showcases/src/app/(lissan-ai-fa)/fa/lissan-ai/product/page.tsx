import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { pageMetaMap, product } from "@/sites/lissan-ai/content.fa";
import { SiteFooter, SiteNav } from "@/sites/lissan-ai/components.fa";

export const metadata: Metadata = pageMeta({
  site: "Lissan AI",
  ...pageMetaMap.product,
  lang: "fa",
});

function AnswerMock() {
  const parts = product.answerMock.text.split(/(\[\d\])/g);
  return (
    <div className="panel">
      <div className="panel-head">
        <span>{product.answerMock.title}</span>
        <span className="panel-tag">پاسخ</span>
      </div>
      <div style={{ padding: 16 }}>
        <p className="mtext" style={{ maxWidth: "56ch", fontSize: 14.5, lineHeight: 1.6 }}>
          {parts.map((part, i) =>
            /^\[\d\]$/.test(part) ? (
              <span key={i} className="cite-mark" style={{ color: "var(--accent)" }}>
                {part}
              </span>
            ) : (
              <span key={i}>{part}</span>
            ),
          )}
        </p>
        <div className="cite-row">
          {product.answerMock.cites.map((c) => (
            <span key={c.id} className="cite-chip">
              <span className="cite-id">[{c.id}]</span> {c.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function SourcesMock() {
  return (
    <div className="panel">
      <div className="panel-head">
        <span>{product.sourcesMock.title}</span>
        <span className="panel-tag">منابع</span>
      </div>
      <div style={{ padding: 16 }}>
        <table className="mini-table">
          <thead>
            <tr>
              {product.sourcesMock.head.map((h) => (
                <th key={h} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {product.sourcesMock.rows.map((row) => (
              <tr key={row[0]}>
                {row.map((cell, i) => (
                  <td key={i} className={i === 2 ? "td-ok" : undefined}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TraceMock() {
  return (
    <div className="panel">
      <div className="panel-head">
        <span>{product.traceMock.title}</span>
        <span className="panel-tag">json</span>
      </div>
      <div className="trace-lines" dir="ltr">
        {product.traceMock.lines.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </div>
    </div>
  );
}

export default function ProductFaPage() {
  return (
    <>
      <SiteNav active="product" />
      <main>
        <header className="u-container" style={{ paddingTop: "clamp(40px, 6vw, 72px)" }}>
          <h1>قابلیت‌ها</h1>
          <p className="lead" style={{ marginTop: 14 }}>
            {product.lead}
          </p>
        </header>

        <section className="u-container first">
          {product.capabilities.map((cap, i) => (
            <div key={cap.num} className={i % 2 === 1 ? "cap flip" : "cap"}>
              <div className="cap-copy">
                <span className="cap-num">{cap.num}</span>
                <h2>{cap.title}</h2>
                <p>{cap.text}</p>
              </div>
              <div>
                {cap.mock === "answer" ? <AnswerMock /> : cap.mock === "sources" ? <SourcesMock /> : <TraceMock />}
              </div>
            </div>
          ))}
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>استقرار</h2>
            <span className="side">یک API در همهٔ حالت‌ها</span>
          </div>
          <div className="table-scroll">
            <table className="big-table">
              <tbody>
                {product.deployment.map((d) => (
                  <tr key={d.title}>
                    <th scope="row" style={{ fontFamily: "var(--font-display)", fontSize: 15.5, color: "var(--ink)" }}>
                      {d.title}
                    </th>
                    <td style={{ color: "var(--muted)" }}>{d.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="u-container">
          <div className="ok-note" role="note">
            <p>{product.honestyNote}</p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
