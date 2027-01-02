import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { facilities, gallery, pageMetaMap } from "@/sites/afaq-university/content.en";
import { PardisGallery, SiteFooter, SiteNav } from "@/sites/afaq-university/components.en";

export const metadata: Metadata = pageMeta({
  site: "Afaq University",
  ...pageMetaMap.pardis,
  lang: "en",
});

export default function PardisPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>Campus and facilities</h1>
          <p className="lead">
            The Afaq campus has one central courtyard and two buildings; every workspace, from lab
            to dormitory, is a few minutes from the others, and all are open for in-person visits.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <figure className="figure" style={{ maxWidth: 760 }}>
            <img
              src="/img/afaq/library.webp"
              alt="The Central Library's reading room at Afaq University, with group tables"
              width={900}
              height={675}
            />
            <figcaption>Central Library, 2nd floor of the Science building — the 120-seat reading room</figcaption>
          </figure>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <div>
              <h2>Campus facilities</h2>
              <p>Five main spaces students use every day.</p>
            </div>
          </div>
          {facilities.map((f) => (
            <div key={f.name} className="fac-row">
              <h3>{f.name}</h3>
              <div>
                <p>{f.desc}</p>
                <p style={{ fontSize: 13, marginTop: 6 }}>{f.meta}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="u-container">
          <div className="sec-head">
            <div>
              <h2>Campus gallery</h2>
              <p>Select any image to enlarge it.</p>
            </div>
          </div>
          <PardisGallery photos={gallery} />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
