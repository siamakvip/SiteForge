import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { classDetails } from "@/sites/harakaat/content";
import { SiteFooter, SiteNav } from "@/sites/harakaat/components";

export const metadata: Metadata = pageMeta({
  site: "استودیو حرکت",
  title: "موبیلیتی فلو — ساختار دقیقه‌به‌دقیقهٔ جلسه",
  description:
    "ساختار ۴۵ دقیقهٔ کلاس موبیلیتی فلو: راه‌اندازی، فلو لگن، فلو ستون فقرات، کار فعال روی دامنهٔ حرکتی و بازگشت.",
  lang: "fa",
});

export default function MobilityFlowPage() {
  const d = classDetails["mobility-flow"];
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container no-line">
          <h1>{d.name}</h1>
          <div className="badges">
            {d.badges.map((b, i) => (
              <span key={b} className={i === 0 ? "badge badge-hot" : "badge"}>
                {b}
              </span>
            ))}
          </div>
          <p className="lead" style={{ marginTop: 18 }}>
            {d.lead}
          </p>
        </section>

        <section className="u-container no-line">
          <div className="sec-head">
            <h2>ساختار دقیقه‌به‌دقیقهٔ جلسه</h2>
          </div>
          <div className="tbl-wrap">
            <table className="mtable">
              <thead>
                <tr>
                  <th scope="col">دقیقه</th>
                  <th scope="col">بخش</th>
                  <th scope="col">چه می‌کنیم</th>
                </tr>
              </thead>
              <tbody>
                {d.blocks.map((b) => (
                  <tr key={b.time}>
                    <td className="mt">{b.time}</td>
                    <td className="mb">{b.title}</td>
                    <td>{b.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="tbl-note">{d.daysNote}</p>
        </section>

        <section className="u-container">
          <div className="splits">
            <figure className="fig">
              <img
                src={d.image.src}
                alt={d.image.alt}
                loading="lazy"
                width={900}
                height={675}
              />
              <figcaption>{d.image.caption}</figcaption>
            </figure>
            <div>
              <h3 className="minilist-title">این کلاس برای چه کسی است</h3>
              <ul className="minilist">
                {d.who.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
              <h3 className="minilist-title" style={{ marginTop: 28 }}>
                چه چیزی با خودتان بیاورید
              </h3>
              <ul className="minilist">
                {d.bring.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="u-container">
          <blockquote className="coach-quote">
            «{d.coachNote}»
            <cite>— {d.coach}، مربی کلاس</cite>
          </blockquote>
        </section>

        <section className="cta-band">
          <div className="u-container">
            <h2>رزرو شیفتهٔ موبیلیتی فلو</h2>
            <div className="hero-cta">
              <Link href="/harakaat/schedule/" className="btn btn-solid">
                دیدن روزهای برگزاری
              </Link>
              <Link href="/harakaat/classes/" className="btn btn-line">
                بازگشت به کلاس‌ها
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
