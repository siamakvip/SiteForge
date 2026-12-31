import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { marvasi, products } from "@/sites/zarrineh/content";
import { CollectionRow, SiteFooter, SiteNav } from "@/sites/zarrineh/components";

export const metadata: Metadata = pageMeta({
  site: "زرینه",
  title: "کالکشن مرواسی ۱۴۰۴",
  description: "قطعه‌های محدود کالکشن مرواسی برای ۱۴۰۴؛ با سری‌نمبر سری ZR-۱۴۰۴ و شناسنامهٔ ماتری.",
  lang: "fa",
  ogImage: "/img/zarrineh/collection.webp",
});

export default function MarvasiPage() {
  const line = products.filter((p) => p.line === "مرواسی ۱۴۰۴");

  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <p className="crumb">{marvasi.crumb}</p>
          <h1>{marvasi.name}</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            دوازده قطعهٔ محدود، سری «ZR-۱۴۰۴»؛ طرح‌ها از گره‌چینی دروازهٔ سرای ملک گرفته شده‌اند.
          </p>
        </div>

        <section style={{ borderTop: "none" }}>
          <div className="u-container two-col">
            <Reveal>
              {marvasi.intro.map((t, i) => (
                <p key={i} style={{ marginBottom: 14, color: i === 0 ? "var(--ink)" : "var(--muted)" }}>
                  {t}
                </p>
              ))}
            </Reveal>
            <Reveal delay={80}>
              <figure className="afigure" style={{ maxWidth: "none", margin: 0 }}>
                <img src="/img/zarrineh/collection.webp" alt="ویترین کالکشن مرواسی در فروشگاه" width={900} height={514} />
                <figcaption>ویترین کالکشن مرواسی — فروشگاه بازار</figcaption>
              </figure>
            </Reveal>
          </div>
        </section>

        {/* جدول قطعات کالکشن */}
        <section>
          <div className="u-container">
            <div className="sec-head">
              <h2>{marvasi.pieceHeading}</h2>
            </div>
            <table className="line-table" aria-label="قطعه‌های کالکشن مرواسی">
              <tbody>
                {line.map((p) => (
                  <tr key={p.serial}>
                    <td>{p.href ? <Link href={p.href}>{p.name}</Link> : p.name}</td>
                    <td>
                      {p.weight} · {p.karat}
                    </td>
                    <td className="lt-note" dir="ltr">
                      {p.serial}
                    </td>
                    <td className="lt-note">{p.href ? "در ویترین" : "به‌زودی در ویترین"}</td>
                  </tr>
                ))}
                {marvasi.extraPieces.map((e) => (
                  <tr key={e.serial}>
                    <td>{e.name}</td>
                    <td>—</td>
                    <td className="lt-note" dir="ltr">
                      {e.serial}
                    </td>
                    <td className="lt-note">{e.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ردیف افقی قطعات کالکشن */}
        <section>
          <div className="u-container">
            <div className="sec-head">
              <h2>قطعه‌های آمادهٔ کالکشن</h2>
              <p>با انگشت یا با دکمه‌های گوشهٔ ردیف، به چپ و راست بروید.</p>
            </div>
            <CollectionRow cat="مرواسی ۱۴۰۴" items={line} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
