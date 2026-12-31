import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { brand, fmtToman, skinPage } from "@/sites/tandarost/content";
import { SiteFooter, SiteNav } from "@/sites/tandarost/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: "کلینیک پوست و مو",
  description:
    "بخش پوست کلینیک تندرست: مشاورهٔ درماتولوژی، درمان آکنه، درموسکوپی و لیزر؛ با هشدارهای واقع‌بینانه و هزینهٔ مکتوب پیش از شروع.",
  lang: "fa",
});

export default function PostDaramadPage() {
  return (
    <>
      <SiteNav />
      <main id="tnd-main">
        <section className="u-container" style={{ paddingBottom: 0 }}>
          <div className="sec-head">
            <span className="kicker">پوست و مو</span>
            <h1>{skinPage.title}</h1>
            <p className="lead" style={{ marginTop: 12 }}>
              {skinPage.lead}
            </p>
          </div>
        </section>

        <section className="u-container" style={{ paddingTop: 28 }}>
          <div className="spec-split">
            <ul className="sub-list">
              {skinPage.items.map((it) => (
                <li key={it.title}>
                  <h3>{it.title}</h3>
                  <p>{it.text}</p>
                </li>
              ))}
            </ul>
            <figure className="content-figure">
              <img src={skinPage.image.src} alt={skinPage.image.alt} width={1152} height={864} loading="lazy" />
              <figcaption>{skinPage.caption}</figcaption>
            </figure>
          </div>
        </section>

        <section className="u-container">
          <div className="warn">
            <h3>{skinPage.warn.title}</h3>
            <ul>
              {skinPage.warn.lines.map((l) => (
                <li key={l.slice(0, 24)}>{l}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>هزینه‌ها</h2>
          </div>
          <div className="tariff-meta">
            <span>تعرفه‌های ویزیت و بررسی بخش پوست</span>
          </div>
          <table className="tariff">
            <thead>
              <tr>
                <th scope="col">خدمت</th>
                <th scope="col">هزینه</th>
              </tr>
            </thead>
            <tbody>
              {skinPage.pricing.map((row) => (
                <tr key={row.label}>
                  <td>{row.label}</td>
                  <td className="price-cell">{fmtToman(row.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="tiny-note" style={{ maxWidth: "72ch" }}>
            {skinPage.pricingNote}
          </p>
        </section>

        <section className="u-container">
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link href="/tandarost/nobat/" className="btn btn-solid">
              نوبت بخش پوست
            </Link>
            <Link href="/tandarost/faq-tarife/" className="btn btn-line">
              پرسش‌های لیزر و هزینه
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
