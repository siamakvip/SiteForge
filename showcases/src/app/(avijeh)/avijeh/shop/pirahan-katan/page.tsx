import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import {
  brand,
  pageMetaMap,
  productBySlug,
  products,
  priceFa,
  sizeCharts,
  type Product,
} from "@/sites/avijeh/content";
import { SiteNav, SiteFooter, ProductView } from "@/sites/avijeh/components";

const p = productBySlug("pirahan-katan")!;

export const metadata: Metadata = pageMeta({
  site: brand.name,
  ...pageMetaMap.pirahan,
  lang: "fa",
  ogImage: p.image,
});

const gallery = [
  { src: p.image, alt: p.alt, caption: "لُک فصل — پیراهن کتان با شلوار ابری" },
  { src: "/img/avijeh/atelier.webp", alt: "میز کار آتلیهٔ آویژه با پارچه‌های کتان", caption: "برش کتان در آتلیه؛ کتان کاشان، رنگ‌رزی گیاهی" },
];

const related: Product[] = [
  ...products.filter((x) => x.slug !== p.slug && x.href),
  ...products.filter((x) => x.slug !== p.slug && !x.href),
].slice(0, 3);

export default function PirahanKatanPage() {
  const chart = sizeCharts.letter;
  return (
    <>
      <SiteNav />
      <main>
        <nav className="u-container crumbs" aria-label="مسیر صفحه">
          <Link href="/avijeh/">خانه</Link>
          <span aria-hidden="true">/</span>
          <Link href="/avijeh/shop/">فروشگاه</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{p.name}</span>
        </nav>

        <div className="u-container pd-head">
          <h1>{p.name}</h1>
          <span className="kicker" style={{ display: "block", marginTop: 8 }}>
            {p.num} — {p.cat} — پاییز ۱۴۰۴
          </span>
          <p className="lead" style={{ marginTop: 10 }}>
            {p.desc}
          </p>
        </div>

        <ProductView p={p} gallery={gallery} />

        <section className="u-container">
          <div className="pd-tables">
            <div>
              <h3 style={{ marginBottom: 12 }}>ترکیب و نگهداری</h3>
              <table className="spec-table">
                <tbody>
                  {p.composition.map(([k, v]) => (
                    <tr key={k}>
                      <td>{k}</td>
                      <td>{v}</td>
                    </tr>
                  ))}
                  <tr>
                    <td>رنگ‌های نام‌دار</td>
                    <td>{p.colors.map((c) => c.name).join("، ")}</td>
                  </tr>
                  <tr>
                    <td>سایزبندی</td>
                    <td>S و M و L و XL — بر پایهٔ جدول اندازه</td>
                  </tr>
                </tbody>
              </table>
              <p className="table-note">
                کتان با شست‌وشوی سرد نرم‌تر می‌شود؛ یقه بعد از ده بار شست‌وشو شکل خودش را نگه می‌دارد.
              </p>
            </div>
            <div>
              <h3 style={{ marginBottom: 12 }}>جدول اندازه</h3>
              <table className="spec-table">
                <thead>
                  <tr>
                    {chart.cols.map((c) => (
                      <th key={c} scope="col">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {chart.rows.map((row) => (
                    <tr key={row[0]}>
                      {row.map((cell, i) => (
                        <td key={i}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="table-note">{chart.note}</p>
            </div>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>کنار این طرح</h2>
            <Link href="/avijeh/shop/" style={{ color: "var(--accent)", fontSize: 14, textDecoration: "none" }}>
              فروشگاه کامل
            </Link>
          </div>
          <div className="rel-grid">
            {related.map((r) => {
              const body = (
                <>
                  <img src={r.image} alt={r.alt} width={96} height={118} loading="lazy" />
                  <span>
                    <b>{r.name}</b>
                    <span>
                      {r.cat} — {priceFa(r.price)}
                    </span>
                  </span>
                </>
              );
              return r.href ? (
                <Link key={r.slug} href={r.href} className="rel-item">
                  {body}
                </Link>
              ) : (
                <div key={r.slug} className="rel-item">
                  {body}
                </div>
              );
            })}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
