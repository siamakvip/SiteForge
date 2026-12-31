import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { aboutStory, advisors, brand, ethics, stats } from "@/sites/haft-aseman/content";
import { SiteFooter, SiteNav } from "@/sites/haft-aseman/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: "دربارهٔ ما",
  description:
    "گروه املاک هفت‌آسمان؛ ۱۴ سال کار در پنج محلهٔ شمال تهران، چهار مشاور ثابت و کد اخلاق مکتوب.",
  lang: "fa",
});

export default function AboutPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <p className="kick">دربارهٔ ما</p>
          <h1>گروهی خانوادگی که فقط در پنج محله کار می‌کند</h1>
          <p className="lead" style={{ marginTop: 10 }}>
            {brand.tagline}
          </p>
        </div>

        <section className="u-container" aria-label="اعداد هفت‌آسمان" style={{ paddingBottom: "clamp(24px,4vw,40px)" }}>
          <div className="stats">
            {stats.map((s) => (
              <div key={s.label} className="stat">
                <p className="stat-num">{s.num}</p>
                <p className="stat-label">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container sec-tight split">
          <div className="prose">
            <h2>از ۱۳۹۰ تا امروز</h2>
            {aboutStory.map((t, i) => (
              <p key={i} style={{ marginTop: i === 0 ? 12 : undefined }}>
                {t}
              </p>
            ))}
          </div>
          <div>
            <h2 style={{ marginBottom: 12 }}>کد اخلاق مکتوب ما</h2>
            <ol className="ethics">
              {ethics.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ol>
            <p className="form-hint" style={{ marginTop: 10 }}>
              این پنج بند در دفترها چاپ شده و کنار میز هر مشاور است؛ اگر خلافش را دیدید، مستقیم به سهراب
              آسمانی خبر بدهید.
            </p>
          </div>
        </section>

        <section className="u-container sec-tight" style={{ paddingBottom: 64 }}>
          <div className="sec-head">
            <div>
              <p className="kick">تیم</p>
              <h2>چهار مشاور ثابت، نه صف مشاورهٔ تلفنی</h2>
            </div>
          </div>
          <div className="advisors">
            {advisors.map((a) => (
              <div key={a.name} className="advisor">
                <span className="initials" aria-hidden="true">
                  {a.initial}
                </span>
                <div>
                  <h3>{a.name}</h3>
                  <p className="adv-role">{a.role}</p>
                  <p className="adv-note">{a.note}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
