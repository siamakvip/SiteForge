import type { Metadata } from "next";
import Link from "next/link";
import { SeriesDetail, SiteFooter, SiteNav } from "@/sites/nazari/components";
import { pageMetaMap, seriesDetails } from "@/sites/nazari/content";

export const metadata: Metadata = pageMetaMap.saltRoads;

export default function SaltRoadsPage() {
  const d = seriesDetails["salt-roads"];
  const next = seriesDetails["night-ferries"];

  return (
    <>
      <SiteNav />
      <main id="main">
        <SeriesDetail d={d} />
        <nav className="u-container detail-nav" aria-label="More series">
          <Link href="/nazari/series/night-ferries/" className="btn">
            Next series: {next.title}
          </Link>
          <Link href="/nazari/series/" className="btn">
            All series
          </Link>
          <Link href="/nazari/prints/" className="btn">
            Prints
          </Link>
        </nav>
      </main>
      <SiteFooter />
    </>
  );
}
