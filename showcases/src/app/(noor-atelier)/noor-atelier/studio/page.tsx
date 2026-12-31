import type { Metadata } from "next";
import { Reveal } from "@/lib/ui";
import { brand, pageMetaMap, studioAwards, team } from "@/sites/noor/content";
import { SiteFooter, SiteNav } from "@/sites/noor/components";

export const metadata: Metadata = pageMetaMap.studio;

export default function StudioPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <h1>آتلیه</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            پنج نفر، یک میز بزرگ، و یک قاعدهٔ ساده: هیچ طرحی بدون حضور کسی که قرار است در آن زندگی کند، مهر نمی‌خورد.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <figure style={{ maxWidth: 760 }}>
            <img
              src="/img/noor/studio-team.webp"
              alt="میزهای کار آتلیه با نقشه‌ها و ماکت‌ها"
              width={1344}
              height={768}
              style={{ borderRadius: 2, width: "100%", height: "auto" }}
            />
            <figcaption style={{ color: "var(--muted)", fontSize: 13, marginTop: 8 }}>
              طبقهٔ سوم، بن‌بست مراد — همان‌جا که همه‌چیز شروع می‌شود.
            </figcaption>
          </figure>
        </section>

        <section className="u-container">
          <h2>تیم</h2>
          <div className="team-list" style={{ marginTop: 20 }}>
            {team.map((t, i) => (
              <Reveal key={t.name} delay={i * 40}>
                <div className="team-row">
                  <span className="num" style={{ fontSize: "1.3rem" }}>
                    {["۰۱", "۰۲", "۰۳", "۰۴", "۰۵"][i]}
                  </span>
                  <span>
                    <strong style={{ fontWeight: 600 }}>{t.name}</strong>
                    <br />
                    <span className="team-role">{t.role}</span>
                  </span>
                  <span className="team-role">{t.note}</span>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container">
          <h2>دو اتفاق بیرونی</h2>
          <ul style={{ marginTop: 14 }}>
            {studioAwards.map((a) => (
              <li key={a} style={{ padding: "6px 0", color: "var(--muted)", listStyle: "none" }}>
                — {a}
              </li>
            ))}
          </ul>
          <p style={{ marginTop: 20, color: "var(--muted)", fontSize: 14 }}>
            {brand.name} از {brand.since} در همین آدرس کار می‌کند.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
