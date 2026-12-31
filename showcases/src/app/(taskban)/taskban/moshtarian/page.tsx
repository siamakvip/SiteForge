import type { Metadata } from "next";
import { pageMetaMap, stories } from "@/sites/taskban/content";
import { SiteFooter, SiteNav } from "@/sites/taskban/components";

export const metadata: Metadata = pageMetaMap.moshtarian;

export default function MoshtarianPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>مشتریان</h1>
          <p className="lead">
            سه روایت از تیم‌های کوچک که کارهایشان را با تسک‌بان می‌چینند؛ بدون آمار، فقط کاری که
            هر روز در محصول می‌کنند.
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
                    <dt>حوزهٔ کار</dt>
                    <dd>{s.field}</dd>
                  </div>
                  <div className="fact">
                    <dt>اندازهٔ تیم</dt>
                    <dd>{s.size}</dd>
                  </div>
                  <div className="fact">
                    <dt>پلن فعال</dt>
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
