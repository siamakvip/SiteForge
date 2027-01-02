import type { Metadata } from "next";
import { listingDetails, pageMetaMap } from "@/sites/haft-aseman/content.en";
import { ListingDetail, SiteFooter, SiteNav } from "@/sites/haft-aseman/components.en";

const d = listingDetails["aparteman-saadatabad"];

export const metadata: Metadata = pageMetaMap.listingSaadatabad;

export default function ApartemanSaadatabadEnPage() {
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
