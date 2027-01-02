import type { Metadata } from "next";
import Link from "next/link";
import { SeriesDetail, SiteFooter, SiteNav } from "@/sites/nazari/components.fa";
import { pageMetaMap, seriesDetails } from "@/sites/nazari/content.fa";

export const metadata: Metadata = pageMetaMap.nightFerries;

export default function NightFerriesPage() {
  const d = seriesDetails["night-ferries"];
  const next = seriesDetails["salt-roads"];

  return (
    <>
      <SiteNav />
      <main id="main">
        <SeriesDetail d={d} />
        <nav className="u-container detail-nav" aria-label="سری‌های دیگر">
          <Link href="/fa/nazari/series/salt-roads/" className="btn">
            سری بعدی: {next.title}
          </Link>
          <Link href="/fa/nazari/series/" className="btn">
            همهٔ سری‌ها
          </Link>
          <Link href="/fa/nazari/prints/" className="btn">
            چاپ‌ها
          </Link>
        </nav>
      </main>
      <SiteFooter />
    </>
  );
}
