import type { Metadata } from "next";
import { toFa } from "@/lib/fa";
import { brief, pageMetaMap, refusals } from "@/sites/par-agency/content";
import { BriefForm, SiteFooter, SiteNav } from "@/sites/par-agency/components";

export const metadata: Metadata = pageMetaMap.brief;

export default function BriefPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>فرم برویف</h1>
          <p className="lead">{brief.lead}</p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="brief-grid">
            <div>
              <BriefForm />
            </div>
            <aside className="brief-aside">
              <h2 className="aside-title">بعد از ارسال</h2>
              <ol className="aside-list">
                {brief.afterSend.map((s, i) => (
                  <li key={s}>
                    <span className="aside-num">{toFa(String(i + 1).padStart(2, "0"))}</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
              <h2 className="aside-title">معمولاً «نه» می‌گوییم به</h2>
              <ul className="aside-list refusal-list">
                {refusals.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              <p className="fine-note" style={{ marginTop: 14 }}>
                {brief.asideNote}
              </p>
            </aside>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
