import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { brand, faPrice, pageMetaMap, signatures } from "@/sites/mehr-namak/content.en";
import { SiteFooter, SiteNav } from "@/sites/mehr-namak/components.en";

export const metadata: Metadata = pageMeta({
  site: brand.short,
  ...pageMetaMap.zafarani,
  lang: "en",
});

export default function DesserZafaraniPage() {
  const d = signatures["desser-zafarani"];
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container">
          <Link href="/en/mehr-namak/menu/" className="crumb">
            Back to the menu
          </Link>
          <div className="dish-head">
            <div className="dish-copy">
              <p className="dish-eyebrow">{d.eyebrow}</p>
              <h1>{d.name}</h1>
              <p className="lead">{d.lead}</p>
              <div className="dish-badges">
                <span className="badge badge-nut">{d.badge}</span>
                <span className="badge" style={{ borderColor: "var(--line-strong)", color: "var(--muted)" }}>
                  Desserts
                </span>
              </div>
              <p className="price-line">{faPrice(d.price)}</p>
            </div>
            <figure className="dish-figure">
              <img src={d.img.src} alt={d.img.alt} width={900} height={675} />
              <figcaption>{d.img.caption}</figcaption>
            </figure>
          </div>
        </div>

        <section className="u-container" style={{ borderTop: "none", paddingTop: "clamp(20px, 4vw, 40px)" }}>
          <div className="dish-body">
            <div className="dish-story">
              {d.story.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <table className="spec-table">
              <tbody>
                {d.specs.map(([k, v]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="u-container" style={{ paddingBottom: "clamp(48px, 8vw, 96px)" }}>
          <div className="cta-strip">
            <div>
              <h2>Before dinner or after it</h2>
              <p>{d.other.label}</p>
            </div>
            <div className="dish-links">
              <Link href={d.other.href} className="btn btn-line">
                Next signature dish
              </Link>
              <Link href="/en/mehr-namak/reserve/" className="btn btn-solid">
                Book a table
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
