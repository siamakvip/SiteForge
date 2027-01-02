import type { Metadata } from "next";
import { carDetails, pageMetaMap } from "@/sites/arian-motors/content.en";
import { CarDetail, SiteFooter, SiteNav } from "@/sites/arian-motors/components.en";

export const metadata: Metadata = pageMetaMap.peugeot208;

export default function Peugeot208GtPage() {
  return (
    <>
      <SiteNav />
      <main>
        <CarDetail d={carDetails["peugeot-208-gt"]} />
      </main>
      <SiteFooter />
    </>
  );
}
