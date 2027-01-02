import type { Metadata } from "next";
import { pageMetaMap } from "@/sites/zarrineh/content.en";
import { CollectionIndex, SiteFooter, SiteNav } from "@/sites/zarrineh/components.en";

export const metadata: Metadata = pageMetaMap.collections;

export default function CollectionsPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <h1>Collections</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Pieces are grouped in four categories; each carries its own weight, karat and serial
            number. Bracelets are made only to commission, in the atelier.
          </p>
        </div>
        <section style={{ borderTop: "none" }}>
          <div className="u-container">
            <CollectionIndex />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
