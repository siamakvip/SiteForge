import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { marvasi, pageMetaMap, products } from "@/sites/zarrineh/content.en";
import { CollectionRow, SiteFooter, SiteNav } from "@/sites/zarrineh/components.en";

export const metadata: Metadata = pageMetaMap.marvasi;

export default function MarvasiPage() {
  const line = products.filter((p) => p.line === "Marvasi 1404");

  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <p className="crumb">{marvasi.crumb}</p>
          <h1>{marvasi.name}</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Twelve limited pieces, the “ZR-1404” series; the patterns are drawn from the girih
            lattice of the Sara-ye Malek gateway — the knotwork the collection is named after.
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
                <img src="/img/zarrineh/collection.webp" alt="The Marvasi vitrine in the bazaar shop" width={900} height={514} />
                <figcaption>The Marvasi vitrine — the bazaar shop</figcaption>
              </figure>
            </Reveal>
          </div>
        </section>

        {/* Collection pieces table */}
        <section>
          <div className="u-container">
            <div className="sec-head">
              <h2>{marvasi.pieceHeading}</h2>
            </div>
            <table className="line-table" aria-label="Pieces of the Marvasi 1404 collection">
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
                    <td className="lt-note">{p.href ? "In the showcase" : "Coming soon to the showcase"}</td>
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

        {/* Horizontal row of collection pieces */}
        <section>
          <div className="u-container">
            <div className="sec-head">
              <h2>Ready pieces of the collection</h2>
              <p>Move along the row with a finger or the buttons at its edge.</p>
            </div>
            <CollectionRow cat="Marvasi 1404" items={line} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
