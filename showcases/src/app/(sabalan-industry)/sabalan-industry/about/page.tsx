import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { Reveal } from "@/lib/ui";
import { toFa } from "@/lib/fa";
import { meta, aboutIntro, timeline, team, certifications, certNote } from "@/sites/sabalan-industry/content";
import { SiteFooter, SiteNav } from "@/sites/sabalan-industry/components";

export const metadata: Metadata = pageMeta({
  site: "صنعت‌گستر سبلان",
  title: meta.about.title,
  description: meta.about.description,
  lang: "fa",
  ogImage: "/img/sabalan/factory-hall.webp",
});

export default function AboutPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container" style={{ padding: "clamp(40px,7vw,72px) 0 8px" }}>
          <h1>دربارهٔ کارخانه</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            {aboutIntro[0]}
          </p>
        </div>

        <section className="u-container sec" style={{ borderTop: "none" }}>
          <div className="sheet-grid">
            <div>
              <figure className="sheet-img">
                <img
                  src="/img/sabalan/factory-hall.webp"
                  alt="سالن مونتاژ کارخانهٔ صنعت‌گستر سبلان در شهرک صنعتی سبلان"
                  width={900}
                  height={514}
                  loading="lazy"
                />
                <figcaption>سالن مونتاژ — خط‌های در حال ساخت و تست نهایی</figcaption>
              </figure>
              <p>{aboutIntro[1]}</p>
            </div>
            <div>
              <figure className="sheet-img">
                <img
                  src="/img/sabalan/workshop-weld.webp"
                  alt="کارگاه جوشکاری شاسی ماشین‌آلات با جوش MIG"
                  width={900}
                  height={675}
                  loading="lazy"
                />
                <figcaption>کارگاه جوشکاری — هر شاسی با برگهٔ بازرسی تحویل مونتاژ می‌شود</figcaption>
              </figure>
              <div className="tour">{`تور صنعتی کارخانه: پنجشنبه‌ها ساعت ۱۰، با هماهنگی قبلی از دفتر فنی.`}</div>
            </div>
          </div>
        </section>

        <section className="u-container sec sec-plain">
          <div className="sec-head">
            <span className="sec-k">۰۱</span>
            <h2>خط زمانی ۲۶ سال</h2>
          </div>
          <div className="timeline">
            {timeline.map((t) => (
              <div key={t.year} className="tl-item">
                <span className="tl-year">{t.year}</span>
                <h3>{t.title}</h3>
                <p>{t.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container sec sec-plain">
          <div className="sec-head">
            <span className="sec-k">۰۲</span>
            <h2>تیم ۱۴ نفره</h2>
          </div>
          <div className="team-grid">
            {team.map((m, i) => (
              <div key={m.name} className="team-row">
                <span className="team-idx">{toFa(String(i + 1).padStart(2, "0"))}</span>
                <div>
                  <span className="team-name">{m.name}</span>
                  <span className="team-role"> — {m.role}</span>
                  <p className="team-note">{m.note}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container sec sec-plain">
          <div className="sec-head">
            <span className="sec-k">۰۳</span>
            <h2>گواهی‌ها</h2>
          </div>
          <div className="cert-list">
            {certifications.map((c) => (
              <Reveal key={c.title}>
                <div className="cert-row">
                  <span className="cert-title">{c.title}</span>
                  <span className="cert-text">{c.text}</span>
                  <span className="cert-tag">نمونهٔ دموی سایت</span>
                </div>
              </Reveal>
            ))}
          </div>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 14 }}>{certNote}</p>
        </section>

        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>دیدن سالن‌ها از نزدیک</h2>
              <p>برای هماهنگی تور صنعتی یا جلسهٔ فنی با واحد طراحی، از طریق صفحهٔ استعلام وقت بگیرید.</p>
            </div>
            <Link href="/sabalan-industry/contact/" className="btn btn-acc">
              رزرو وقت بازدید
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
