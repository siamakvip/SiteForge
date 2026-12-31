import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { toFa } from "@/lib/fa";
import { pageMeta } from "@/lib/seo";
import { RiskNote, SiteFooter, SiteNav } from "@/sites/sarmaye-negar/components";
import { about, brand, pageMetaMap } from "@/sites/sarmaye-negar/content";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: pageMetaMap.about.title,
  description: pageMetaMap.about.description,
  lang: "fa",
});

export default function AboutPage() {
  return (
    <>
      <SiteNav />
      <main>
        <section className="manifest no-line">
          <div className="u-container" style={{ padding: "clamp(44px,8vw,96px) 0" }}>
            <Reveal>
              <p className="kicker" style={{ color: "rgba(246,244,238,0.66)" }}>
                {about.manifestTitle}
              </p>
              <blockquote>
                «چیزی برای فروش نداریم؛ همین، تنها <b>تعارض منافع</b> ما را حذف می‌کند.»
              </blockquote>
              <cite>— {brand.name}، از پاییز {toFa(brand.since)}</cite>
            </Reveal>
          </div>
        </section>

        <section className="u-container">
          <div className="about-cols">
            <div>
              <h2>{about.methodologyTitle}</h2>
              <div style={{ marginTop: 14 }}>
                {about.methodology.map((p) => (
                  <p key={p} style={{ marginBottom: 12, fontSize: 15 }}>
                    {p}
                  </p>
                ))}
              </div>
              <p style={{ marginTop: 18, color: "var(--muted)", fontSize: 14 }}>{about.sinceNote}</p>
            </div>
            <div>
              <h2>{about.ethicsTitle}</h2>
              <ul className="ethics" style={{ marginTop: 14 }}>
                {about.ethics.map((e, i) => (
                  <li key={e}>
                    <span className="no">{toFa(String(i + 1).padStart(2, "0"))}</span>
                    <span>{e}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="u-container">
          <div className="duo">
            <div>
              <h2>ادامهٔ گفت‌وگو</h2>
              <p style={{ marginTop: 12 }}>
                اگر مرزهای کار ما به وضعیت شما می‌خورد، جلسهٔ اول یک ساعت، بدون هزینه و بدون تعهد
                است. اگر فقط می‌خواهید بیشتر بخوانید، ایندکس گزارش‌ها باز است.
              </p>
              <div style={{ display: "flex", gap: 12, marginTop: 20, flexWrap: "wrap" }}>
                <Link href="/sarmaye-negar/contact/" className="btn btn-solid">
                  درخواست جلسهٔ اول
                </Link>
                <Link href="/sarmaye-negar/didgahha/" className="btn btn-line">
                  ایندکس دیدگاه‌ها
                </Link>
              </div>
            </div>
            <RiskNote />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
