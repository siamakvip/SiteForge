import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { ArchiveMasonry, SeriesRow, SiteFooter, SiteNav } from "@/sites/nazari/components.fa";
import { archivePhotos, hero, pageMetaMap, series } from "@/sites/nazari/content.fa";

export const metadata: Metadata = pageMetaMap.home;

export default function NazariFaHomePage() {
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
            <span dir="ltr">{hero.cam}</span>
          </figcaption>
        </figure>

        <section className="u-container srows" aria-label="سری‌های منتخب">
          {featured.map((s, i) => (
            <Reveal key={s.slug}>
              <SeriesRow s={s} flip={i % 2 === 1} />
            </Reveal>
          ))}
        </section>

        <section className="u-container sec">
          <div className="sec-head">
            <h2>از آرشیو</h2>
          </div>
          <p className="sec-lead">
            قاب‌هایی از سه سریِ آرشیوشده، برای این صفحه برش خورده‌اند. چاپ بعضی از این قاب‌ها موجود
            است؛ صفحهٔ چاپ‌ها را ببینید.
          </p>
          <ArchiveMasonry photos={archivePhotos} />
          <div className="cta-row">
            <Link href="/fa/nazari/series/" className="btn">
              همهٔ سری‌ها
            </Link>
            <Link href="/fa/nazari/prints/" className="btn">
              چاپ‌ها
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
