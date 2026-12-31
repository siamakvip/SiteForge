import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { faPrice, pageMetaMap, signatures } from "@/sites/mehr-namak/content";
import { SiteFooter, SiteNav } from "@/sites/mehr-namak/components";

export const metadata: Metadata = pageMeta({
  site: "مِهر و نمک",
  ...pageMetaMap.zafarani,
  lang: "fa",
});

export default function DesserZafaraniPage() {
  const d = signatures["desser-zafarani"];
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container">
          <Link href="/mehr-namak/menu/" className="crumb">
            بازگشت به منو
          </Link>
          <div className="dish-head">
            <div className="dish-copy">
              <p className="dish-eyebrow">{d.eyebrow}</p>
              <h1>{d.name}</h1>
              <p className="lead">{d.lead}</p>
              <div className="dish-badges">
                <span className="badge badge-nut">{d.badge}</span>
                <span className="badge" style={{ borderColor: "var(--line-strong)", color: "var(--muted)" }}>
                  دسر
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
              <h2>قبل از غذا یا بعدش</h2>
              <p>{d.other.label}</p>
            </div>
            <div className="dish-links">
              <Link href={d.other.href} className="btn btn-line">
                غذای امضای بعدی
              </Link>
              <Link href="/mehr-namak/reserve/" className="btn btn-solid">
                رزرو میز
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
