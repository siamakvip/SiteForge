import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { toFa } from "@/lib/fa";
import { pageMetaMap, studio, team } from "@/sites/par-agency/content";
import { SiteFooter, SiteNav } from "@/sites/par-agency/components";

export const metadata: Metadata = pageMetaMap.studio;

export default function StudioPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>آتلیه</h1>
          <p className="lead">{studio.lead}</p>
        </div>

        <section className="u-container" style={{ borderTop: "none", paddingTop: 0 }}>
          <figure className="case-cover studio-photo">
            <img
              src={studio.image.src}
              alt={studio.image.alt}
              width={studio.image.w}
              height={studio.image.h}
              loading="lazy"
            />
            <figcaption>{studio.caption}</figcaption>
          </figure>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>سه قاعدهٔ خانه</h2>
          </div>
          {studio.rules.map((r, i) => (
            <Reveal key={r.title} delay={i * 40}>
              <div className="step">
                <span className="step-num">{toFa(String(i + 1).padStart(2, "0"))}</span>
                <div>
                  <h3>{r.title}</h3>
                  <p>{r.text}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>۹ نفر</h2>
            <span className="sec-link">به ترتیب ورود، نه به ترتیب اهمیت</span>
          </div>
          <div className="team-list">
            {team.map((t, i) => (
              <Reveal key={t.name} delay={i * 30}>
                <div className="team-row">
                  <span className="team-num">{toFa(String(i + 1).padStart(2, "0"))}</span>
                  <span className="team-name">{t.name}</span>
                  <span className="team-role">{t.role}</span>
                  <span className="team-note">{t.note}</span>
                </div>
              </Reveal>
            ))}
          </div>
          <p className="work-note">{studio.note}</p>
        </section>

        <section className="cta-band">
          <div className="u-container">
            <h2>کار با تیم</h2>
            <p>
              هر کمپین با پنج نفر از همین نه نفر اجرا می‌شود؛ همان‌ها که سر نصب هم می‌روند.
            </p>
            <Link href="/par-agency/brief/" className="btn">
              پر کردن فرم برویف
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
