import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap, priceEn, productBySlug } from "@/sites/zarrineh/content.en";
import { ProductGallery, ProductInquiry, SiteFooter, SiteNav } from "@/sites/zarrineh/components.en";

export const metadata: Metadata = pageMetaMap.ringAva;

const p = productBySlug("ring-ava");

const photos = [
  { src: "/img/zarrineh/ring-ava.webp", alt: "Full view of the Ava Ring on a dark ground", caption: "Full view — square shank, open back" },
  { src: "/img/zarrineh/hero-macro.webp", alt: "Macro of the diamond being set into the Ava's gold mount", caption: "Macro — the stone set by hand" },
  { src: "/img/zarrineh/workshop.webp", alt: "The Zarrineh polishing bench at the finishing stage", caption: "Finishing bench — the polishing stage" },
];

const story = [
  "Ava began as a pencil sketch: a square-section shank, open at the back, and a stone seated slightly toward the fingers rather than dead-centre. The CAD model was settled with the client over four sessions; the wax was printed and cast, and the stone was set by hand.",
  "The final weight came to 4.85 g — two tenths of a gram more than the first drawing, because the underside of the shank was widened. That difference is recorded in the certified dossier.",
];

export default function RingAvaPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container pd">
          <div className="pd-media">
            <ProductGallery photos={photos} />
          </div>
          <div className="pd-info">
            <p className="crumb">
              <Link href="/en/zarrineh/collections/" style={{ color: "var(--accent)" }}>
                Collections
              </Link>{" "}
              / Rings — Marvasi 1404 series
            </p>
            <h1>{p.name}</h1>
            <p className="pd-price">{priceEn(p.price)}</p>
            <p className="pd-blurb">{p.blurb}</p>
            <table className="spec-table" aria-label="Certified dossier of the Ava Ring" style={{ marginTop: 22 }}>
              <tbody>
                <tr>
                  <td colSpan={2} className="spec-title">
                    Certified Dossier
                  </td>
                </tr>
                <tr>
                  <td>Weight</td>
                  <td>{p.weight}</td>
                </tr>
                <tr>
                  <td>Karat</td>
                  <td>{p.karat}</td>
                </tr>
                <tr>
                  <td>Gemstone</td>
                  <td>{p.stone}</td>
                </tr>
                <tr>
                  <td>Serial number</td>
                  <td dir="ltr">{p.serial}</td>
                </tr>
                <tr>
                  <td>Method of making</td>
                  <td>Hand work + CAD model</td>
                </tr>
                <tr>
                  <td>Warranty</td>
                  <td>Five years of free inspection and polishing</td>
                </tr>
              </tbody>
            </table>
            <p className="pd-note">A printed copy of the certified dossier is delivered with the piece.</p>
            <div className="pd-actions">
              <Link href="/en/zarrineh/collections/" className="btn btn-line">
                All collections
              </Link>
              <Link href="/en/zarrineh/services/" className="btn btn-line">
                Care services
              </Link>
            </div>
          </div>
        </div>

        <section>
          <div className="u-container two-col">
            <div>
              <h2>Today's price quote</h2>
              <p style={{ color: "var(--muted)", marginTop: 12 }}>
                If you want this same design in another weight or karat, tell us the approximate
                weight and the karat; we multiply the day's gold rate by the weight, add the making
                charge, and a specialist will call you with the figure.
              </p>
              <p style={{ color: "var(--muted)", marginTop: 10 }}>
                For changes to the design — a narrower shank, or setting a family stone — place a
                design order on the{" "}
                <Link href="/en/zarrineh/atelier/" style={{ color: "var(--accent)" }}>
                  atelier
                </Link>{" "}
                page.
              </p>
            </div>
            <ProductInquiry productName={p.name} />
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <h2>How it was made</h2>
            </div>
            {story.map((s, i) => (
              <p key={i} style={{ color: i === 0 ? "var(--ink)" : "var(--muted)", marginBottom: 12 }}>
                {s}
              </p>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
