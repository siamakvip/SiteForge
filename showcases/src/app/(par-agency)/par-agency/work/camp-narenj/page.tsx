import type { Metadata } from "next";
import Link from "next/link";
import { Lightbox, Reveal } from "@/lib/ui";
import { toFa } from "@/lib/fa";
import { caseNarenj, pageMetaMap } from "@/sites/par-agency/content";
import { SiteFooter, SiteNav } from "@/sites/par-agency/components";

export const metadata: Metadata = pageMetaMap.narenj;

const SECTIONS = [
  { title: "مسئله", body: caseNarenj.issue },
  { title: "ایده", body: caseNarenj.idea },
  { title: "اجرا", body: caseNarenj.execution },
] as const;

export default function CampNarenjPage() {
  const c = caseNarenj;
  return (
    <>
      <SiteNav />
      <main id="main">
        <article>
          <header className="u-container case-head">
            <p className="case-kicker">
              <Link href="/par-agency/work/">کارها</Link> / کمپین — {c.year} / {c.sector}
            </p>
            <h1>{c.campaign}</h1>
            <p className="lead">{c.summary}</p>
          </header>

          <div className="u-container">
            <figure className="case-cover">
              <img src={c.cover.src} alt={c.cover.alt} width={c.cover.w} height={c.cover.h} />
              <figcaption>{c.cover.caption}</figcaption>
            </figure>

            <table className="spec-table">
              <tbody>
                {c.specs.map(([k, v]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {SECTIONS.map((s, i) => (
            <Reveal key={s.title}>
              <section className="u-container case-sec" style={{ borderTop: "1px solid var(--line)" }}>
                <span className="case-sec-num">{toFa(String(i + 1).padStart(2, "0"))}</span>
                <div>
                  <h2>{s.title}</h2>
                  {s.body.map((p, j) => (
                    <p key={j}>{p}</p>
                  ))}
                </div>
              </section>
            </Reveal>
          ))}

          <Reveal>
            <section className="u-container case-sec" style={{ borderTop: "1px solid var(--line)" }}>
              <span className="case-sec-num">{toFa(String(4).padStart(2, "0"))}</span>
              <div>
                <h2>نتیجه</h2>
                <p>
                  ارزیابی ما با خودمان سخت‌گیرانه بود: جمله شنیده شد، اما تا فروش، یک فصل فاصله
                  هست. دو ماه بعد، اعداد این‌ها بود:
                </p>
                <div className="case-stats">
                  {c.stats.map((s) => (
                    <div className="case-stat" key={s.label}>
                      <b>{s.value}</b>
                      <span>{s.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </Reveal>

          <section className="u-container" style={{ borderTop: "1px solid var(--line)" }}>
            <h2>گالری کمپین</h2>
            <p className="gallery-note">برای بزرگ‌نمایی روی هر تصویر بزنید.</p>
            <Lightbox photos={c.gallery} />
          </section>

          <section className="cta-band">
            <div className="u-container">
              <h2>کمپین بعدی</h2>
              <p>
                کمپین فرهنگی «ادامه دارد» برای نشر هشت؛ همان قاعده با ابزار دیگری: فقط جملهٔ اول
                رمان.
              </p>
              <div className="cta-actions">
                <Link href="/par-agency/work/camp-ketab/" className="btn">
                  دیدن کمپین «ادامه دارد»
                </Link>
                <Link href="/par-agency/work/" className="btn btn-line">
                  همهٔ کارها
                </Link>
              </div>
            </div>
          </section>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
