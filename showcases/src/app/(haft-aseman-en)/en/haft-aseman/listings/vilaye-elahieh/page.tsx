import type { Metadata } from "next";
import { listingDetails, pageMetaMap } from "@/sites/haft-aseman/content.en";
import { ListingDetail, SiteFooter, SiteNav } from "@/sites/haft-aseman/components.en";

const d = listingDetails["vilaye-elahieh"];

export const metadata: Metadata = pageMetaMap.listingElahieh;

export default function VilayeElahiehEnPage() {
  return (
    <>
      <SiteNav />
      <main>
        <ListingDetail d={d} />
      </main>
      <SiteFooter />
    </>
  );
}
