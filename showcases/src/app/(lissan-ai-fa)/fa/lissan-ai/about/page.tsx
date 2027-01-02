import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { about, pageMetaMap } from "@/sites/lissan-ai/content.fa";
import { SiteFooter, SiteNav } from "@/sites/lissan-ai/components.fa";

export const metadata: Metadata = pageMeta({
  site: "Lissan AI",
  ...pageMetaMap.about,
  lang: "fa",
});

export default function AboutFaPage() {
  return (
    <>
      <SiteNav active="about" />
      <main>
        <header className="u-container" style={{ paddingTop: "clamp(40px, 6vw, 72px)" }}>
          <h1>درباره</h1>
          <p className="lead" style={{ marginTop: 14 }}>
            {about.lead}
          </p>
        </header>

        <section className="u-container first">
          <div className="doc-body">
            {about.story.map((p, i) => (
              <p key={i} style={{ marginBottom: 16 }}>
                {p}
              </p>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>{about.modelCard.title}</h2>
            <span className="side">با هر انتشار منتشر می‌شود</span>
          </div>
          <div className="doc-body">
            <div className="table-scroll">
              <table className="big-table">
                <thead>
                  <tr>
                    {about.modelCard.head.map((h) => (
                      <th key={h} scope="col">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {about.modelCard.rows.map((row) => (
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

        <section className="u-container">
          <div className="sec-head">
            <h2>تیم</h2>
            <span className="side">چهار نفر، یک محدودیت</span>
          </div>
          <div>
            {about.team.map((t) => (
              <div key={t.name} className="team-row">
                <span className="t-name">{t.name}</span>
                <span className="t-role">{t.role}</span>
                <p>{t.note}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>{about.limitationsTitle}</h2>
            <span className="side">کنترل‌شده با انتشار فعلی</span>
          </div>
          <ul className="limits-list">
            {about.limitations.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
