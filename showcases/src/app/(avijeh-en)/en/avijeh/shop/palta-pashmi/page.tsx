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
} from "@/sites/avijeh/content.en";
import { SiteNav, SiteFooter, ProductView } from "@/sites/avijeh/components.en";

const p = productBySlug("palta-pashmi")!;

export const metadata: Metadata = pageMeta({
  site: brand.name,
  ...pageMetaMap.palta,
  lang: "en",
  ogImage: p.image,
});

const gallery = [
  { src: p.image, alt: p.alt, caption: "Season look — the pomegranate coat from behind" },
  { src: "/img/avijeh/fabric-detail.webp", alt: "Close-up of Kashan wool cloth", caption: "Cloth before the cut; a numbered bolt from a Kashan workshop" },
];

const related: Product[] = [
  ...products.filter((x) => x.slug !== p.slug && x.href),
  ...products.filter((x) => x.slug !== p.slug && !x.href),
].slice(0, 3);

export default function PaltaPashmiPage() {
  const chart = sizeCharts.letter;
  return (
    <>
      <SiteNav />
      <main>
        <nav className="u-container crumbs" aria-label="Breadcrumb">
          <Link href="/en/avijeh/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/en/avijeh/shop/">Shop</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{p.name}</span>
        </nav>

        <div className="u-container pd-head">
          <h1>{p.name}</h1>
          <span className="kicker" style={{ display: "block", marginTop: 8 }}>
            {p.num} — {p.cat} — Autumn 2025
          </span>
          <p className="lead" style={{ marginTop: 10 }}>
            {p.desc}
          </p>
        </div>

        <ProductView p={p} gallery={gallery} />

        <section className="u-container">
          <div className="pd-tables">
            <div>
              <h3 style={{ marginBottom: 12 }}>Composition & care</h3>
              <table className="spec-table">
                <tbody>
                  {p.composition.map(([k, v]) => (
                    <tr key={k}>
                      <td>{k}</td>
                      <td>{v}</td>
                    </tr>
                  ))}
                  <tr>
                    <td>Named colors</td>
                    <td>{p.colors.map((c) => c.name).join(", ")}</td>
                  </tr>
                  <tr>
                    <td>Sizing</td>
                    <td>S, M, L and XL — per the size chart</td>
                  </tr>
                </tbody>
              </table>
              <p className="table-note">
                The main seams are twin-stitched and the lining can be opened out; first-year repairs are done free at the atelier.
              </p>
            </div>
            <div>
              <h3 style={{ marginBottom: 12 }}>Size chart</h3>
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
            <h2>Alongside this design</h2>
            <Link href="/en/avijeh/shop/" style={{ color: "var(--accent)", fontSize: 14, textDecoration: "none" }}>
              The full shop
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
