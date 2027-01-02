import type { Metadata } from "next";
import { pageMetaMap, stories } from "@/sites/taskban/content.en";
import { SiteFooter, SiteNav } from "@/sites/taskban/components.en";

export const metadata: Metadata = pageMetaMap.moshtarian;

export default function MoshtarianEnPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>Customers</h1>
          <p className="lead">
            Three stories from small teams who run their work with Taskban; no statistics — just
            what they do in the product every day.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: 0, paddingTop: 12 }}>
          {stories.map((s) => (
            <article className="story" key={s.team}>
              <div>
                <span className="label">{s.team}</span>
                <blockquote>{s.quote}</blockquote>
                <p className="who">
                  <b>{s.person}</b> — {s.role}
                </p>
              </div>
              <aside className="story-aside">
                <dl>
                  <div className="fact">
                    <dt>Field</dt>
                    <dd>{s.field}</dd>
                  </div>
                  <div className="fact">
                    <dt>Team size</dt>
                    <dd>{s.size}</dd>
                  </div>
                  <div className="fact">
                    <dt>Current plan</dt>
                    <dd>{s.plan}</dd>
                  </div>
                </dl>
                <p className="usage">{s.usage}</p>
              </aside>
            </article>
          ))}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
