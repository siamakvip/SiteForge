import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { ArchiveMasonry, SeriesRow, SiteFooter, SiteNav } from "@/sites/nazari/components";
import { archivePhotos, hero, pageMetaMap, series } from "@/sites/nazari/content";

export const metadata: Metadata = pageMetaMap.home;

export default function NazariHomePage() {
  const featured = series.filter((s) => s.href);

  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container hero-head">
          <h1>
            {hero.titleLead} <em>{hero.titleEm}</em>.
          </h1>
          <p className="lead">{hero.lead}</p>
          <p className="hero-meta">{hero.meta}</p>
        </section>

        <figure className="bleed">
          <img src={hero.image.src} alt={hero.image.alt} width={1344} height={768} />
          <figcaption className="u-container bleed-cap">
            <span>{hero.caption}</span>
            <span>{hero.cam}</span>
          </figcaption>
        </figure>

        <section className="u-container srows" aria-label="Selected series">
          {featured.map((s, i) => (
            <Reveal key={s.slug}>
              <SeriesRow s={s} flip={i % 2 === 1} />
            </Reveal>
          ))}
        </section>

        <section className="u-container sec">
          <div className="sec-head">
            <h2>From the archive</h2>
          </div>
          <p className="sec-lead">
            Frames from the three archived series, cropped for this page. Prints of some of these are
            available; see the prints page.
          </p>
          <ArchiveMasonry photos={archivePhotos} />
          <div className="cta-row">
            <Link href="/nazari/series/" className="btn">
              All series
            </Link>
            <Link href="/nazari/prints/" className="btn">
              Prints
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
