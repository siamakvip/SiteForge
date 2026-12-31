import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { toFa } from "@/lib/fa";
import { brand, faq, fmtToman, tariff } from "@/sites/tandarost/content";
import { FaqSearch, SiteFooter, SiteNav } from "@/sites/tandarost/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: "پرسش‌های پرتکرار و تعرفه‌ها",
  description:
    "پاسخ پرسش‌های پرتکرار دربارهٔ نوبت‌ها، هزینه‌ها، بیمه، آزمایشگاه، لیزر و روان‌درمانی؛ همراه با جدول تعرفهٔ کلینیک تندرست.",
  lang: "fa",
});

export default function FaqTarifePage() {
  return (
    <>
      <SiteNav />
      <main id="tnd-main">
        <section className="u-container" style={{ paddingBottom: 0 }}>
          <div className="sec-head">
            <span className="kicker">شفافیت</span>
            <h1>پرسش‌های پرتکرار و تعرفه‌ها</h1>
            <p className="lead" style={{ marginTop: 12 }}>
              هر چیزی که معمولاً قبل از اولین مراجعه پرسیده می‌شود؛ اگر پاسخ پرسش شما این‌جا
              نبود، با پذیرش تماس بگیرید.
            </p>
          </div>
          <FaqSearch />
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>تعرفهٔ خدمات</h2>
          </div>
          <div className="tariff-meta">
            <span>{tariff.updated}</span>
            <span>ویزیت‌ها: ۴۵۰ تا ۹۸۰ هزار تومان</span>
          </div>
          <table className="tariff">
            <thead>
              <tr>
                <th scope="col">خدمت</th>
                <th scope="col">هزینه</th>
                <th scope="col">توضیح</th>
              </tr>
            </thead>
            <tbody>
              {tariff.rows.map((row) => (
                <tr key={row.title}>
                  <td>{row.title}</td>
                  <td className="price-cell">{fmtToman(row.price)}</td>
                  <td className="note-cell">{row.note || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="tiny-note">{tariff.note}</p>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>بیمه و پرداخت</h2>
          </div>
          <ul className="sub-list" style={{ maxWidth: 760 }}>
            {tariff.insurance.map((line) => (
              <li key={line.slice(0, 24)}>
                <p>{line}</p>
              </li>
            ))}
          </ul>
          <div style={{ display: "flex", gap: 12, marginTop: 24, flexWrap: "wrap" }}>
            <Link href="/tandarost/nobat/" className="btn btn-solid">
              گرفتن نوبت
            </Link>
            <Link href="/tandarost/contact/" className="btn btn-line">
              پرسیدن از پذیرش
            </Link>
          </div>
          <p className="tiny-note">
            جمعِ پرسش‌های این صفحه: {toFa(faq.length)} پرسش در پنج گروه.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
