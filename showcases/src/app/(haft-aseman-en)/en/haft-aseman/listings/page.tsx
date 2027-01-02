import type { Metadata } from "next";
import { listingsIntro, pageMetaMap } from "@/sites/haft-aseman/content.en";
import { ListingsExplorer, SiteFooter, SiteNav } from "@/sites/haft-aseman/components.en";

export const metadata: Metadata = pageMetaMap.listings;

export default function ListingsEnPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <p className="kick">{listingsIntro.kick}</p>
          <h1>{listingsIntro.title}</h1>
          <p className="lead" style={{ marginTop: 10 }}>
            {listingsIntro.lead}
          </p>
        </div>
        <ListingsExplorer />
      </main>
      <SiteFooter />
    </>
  );
}
