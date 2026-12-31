import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { studio, team } from "@/sites/rokh-studio/content";
import { SiteFooter, SiteNav } from "@/sites/rokh-studio/components";

export const metadata: Metadata = pageMeta({
  site: "استودیو رُخ",
  title: "استودیو",
  description: "روش ۵۰ دقیقه‌ای استودیو رُخ و تیم چهارنفره در کریم‌خان تهران.",
  lang: "fa",
});

export default function RokhStudioPage() {
  return (
    <>
      <SiteNav />
      <main id="rokh-main">
        <div className="u-container pagehead">
          <span className="idx">۰۲ — استودیو</span>
          <h1>چهار نفر، یک اتاق، پنج قاعدهٔ مکتوب.</h1>
          <p className="lead">
            استودیو رُخ از ۱۳۹۷ در کریم‌خان کار می‌کند. هیچ جلسه‌ای بیش از ۵۰ دقیقه نیست و هیچ
            تصمیمی بدون ثبت مکتوب گرفته نمی‌شود.
          </p>
        </div>

        <section className="u-container">
          <figure className="wall-figure" style={{ maxWidth: 760 }}>
            <img
              src={studio.wall.src}
              alt={studio.wall.alt}
              width={studio.wall.w}
              height={studio.wall.h}
              loading="lazy"
            />
            <figcaption>{studio.wall.caption}</figcaption>
          </figure>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <span className="idx">۰۱</span>
            <h2>روش ۵۰ دقیقه‌ای</h2>
          </div>
          <div className="rules">
            {studio.rules.map((r) => (
              <div className="rule" key={r.num}>
                <span className="rn">{r.num}</span>
                <div>
                  <h3 style={{ marginBottom: 6 }}>{r.title}</h3>
                  <p>{r.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <span className="idx">۰۲</span>
            <h2>تیم</h2>
          </div>
          <div className="team-list">
            {team.map((t, i) => (
              <div className="trow" key={t.name}>
                <span className="tn">{["۰۱", "۰۲", "۰۳", "۰۴"][i]}</span>
                <span>
                  <strong style={{ fontWeight: 600 }}>{t.name}</strong>
                  <br />
                  <span className="trole">{t.role}</span>
                </span>
                <span className="tnote">{t.note}</span>
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
