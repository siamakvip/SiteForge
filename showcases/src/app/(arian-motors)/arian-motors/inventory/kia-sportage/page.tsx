import type { Metadata } from "next";
import { carDetails, pageMetaMap } from "@/sites/arian-motors/content";
import { CarDetail, SiteFooter, SiteNav } from "@/sites/arian-motors/components";

export const metadata: Metadata = pageMetaMap.sportage;

export default function KiaSportagePage() {
  return (
    <>
      <SiteNav />
      <main>
        <CarDetail d={carDetails["kia-sportage"]} />
      </main>
      <SiteFooter />
    </>
  );
}
