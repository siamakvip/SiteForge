import type { Metadata } from "next";
import { pageMetaMap } from "@/sites/kajestan/content.en";
import { GalleryExplorer, SiteFooter, SiteNav } from "@/sites/kajestan/components.en";

export const metadata: Metadata = pageMetaMap.gallery;

export default function GalleryPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container" style={{ paddingTop: "clamp(28px, 5vw, 56px)" }}>
          <p className="kicker">From the forest road to the breakfast table</p>
          <h1>Gallery</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Filter the photos by category and tap any image to see it larger. The lightbox works
            with the arrow keys too.
          </p>
        </section>
        <section className="u-container">
          <GalleryExplorer />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
