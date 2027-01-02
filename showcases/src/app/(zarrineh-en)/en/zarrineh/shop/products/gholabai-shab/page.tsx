import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap, priceEn, productBySlug } from "@/sites/zarrineh/content.en";
import { ProductGallery, ProductInquiry, SiteFooter, SiteNav } from "@/sites/zarrineh/components.en";

export const metadata: Metadata = pageMetaMap.gholabaiShab;

const p = productBySlug("gholabai-shab");

const photos = [
  { src: "/img/zarrineh/gholabai.webp", alt: "Full view of the Gholabai-e Shab pendant with its turquoise drop", caption: "Full view — hand-woven gholabai chain" },
  { src: "/img/zarrineh/collection.webp", alt: "The Gholabai-e Shab beside the other pieces of the Marvasi collection", caption: "In the showcase, beside the collection pieces" },
  { src: "/img/zarrineh/workshop.webp", alt: "The Zarrineh workbench while the gholabai chain is being woven", caption: "The workbench — the weaving stage" },
];

const story = [
  "Gholabai is a chain woven from 0.35 mm gold wire, loop by loop, by hand and without a form. For “Shab” — the Night Sweet — one hundred and forty links were woven, and the Nishapur turquoise drop at the end detaches with its own spring-ring clasp.",
  "Hand weaving means the weight of the piece cannot be predicted to the last link; the weight written in the certified dossier was measured after the final polish.",
];

export default function GholabaiShabPage() {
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
              / Pendants — Marvasi 1404 series
            </p>
            <h1>{p.name}</h1>
            <p className="pd-price">{priceEn(p.price)}</p>
            <p className="pd-blurb">{p.blurb}</p>
            <table
              className="spec-table"
              aria-label="Certified dossier of the Gholabai-e Shab pendant"
              style={{ marginTop: 22 }}
            >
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
                  <td>Hand-woven gholabai chain, one hundred and forty links</td>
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
                If you want this design in another weight or karat — or a bespoke gholabai chain
                with a drop of your own choosing — tell us the approximate weight and the karat; a
                specialist will call and work out the day's price for you.
              </p>
              <p style={{ color: "var(--muted)", marginTop: 10 }}>
                A gholabai chain woven entirely from scratch is ordered on the{" "}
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
