import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { yaddasht07 } from "@/sites/rokh-studio/content";
import { SiteFooter, SiteNav } from "@/sites/rokh-studio/components";

export const metadata: Metadata = pageMeta({
  site: "استودیو رُخ",
  title: "یادداشت ۰۷ — چرا برند‌بوک‌های ۸۰ صفحه‌ای کار نمی‌کنند",
  description:
    "برندبوک جای مرجع است، نه جای نمایش؛ چرا کمینهٔ ۲۴ صفحه‌ای کار می‌کند و ۸۰ صفحه‌ای نه.",
  lang: "fa",
});

export default function RokhYaddasht07Page() {
  return (
    <>
      <SiteNav />
      <main id="rokh-main">
        <div className="u-container pagehead">
          <span className="idx">۰۴ — ژورنال / یادداشت ۰۷</span>
          <h1>چرا برند‌بوک‌های ۸۰ صفحه‌ای کار نمی‌کنند</h1>
          <div className="article">
            <div className="art-meta">
              {yaddasht07.meta.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
            <p>{yaddasht07.lead}</p>

            {yaddasht07.sections.slice(0, 2).map((s) => (
              <div className="artsec" key={s.num}>
                <div className="artsec-head">
                  <span className="idx">{s.num}</span>
                  <h2 style={{ fontSize: "1.35rem" }}>{s.title}</h2>
                </div>
                {s.body.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            ))}

            <blockquote className="pullquote">{yaddasht07.pullquote}</blockquote>

            {yaddasht07.sections.slice(2).map((s) => (
              <div className="artsec" key={s.num}>
                <div className="artsec-head">
                  <span className="idx">{s.num}</span>
                  <h2 style={{ fontSize: "1.35rem" }}>{s.title}</h2>
                </div>
                {s.body.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            ))}

            <div className="artsec">
              <div className="artsec-head">
                <span className="idx">۰۵</span>
                <h2 style={{ fontSize: "1.35rem" }}>جمع‌بندی</h2>
              </div>
              <p>{yaddasht07.closing}</p>
            </div>
          </div>
        </div>

        <section className="u-container">
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link href="/rokh-studio/journal/" className="btn btn-line">
              بازگشت به ژورنال
            </Link>
            <Link href="/rokh-studio/contact/" className="btn btn-solid">
              جلسهٔ اول بدون هزینه
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
