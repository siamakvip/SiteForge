import type { Metadata } from "next";
import { pageMetaMap, rooms } from "@/sites/kajestan/content.en";
import { RoomDetail, SiteFooter, SiteNav } from "@/sites/kajestan/components.en";

export const metadata: Metadata = pageMetaMap.atr;

const room = rooms.find((r) => r.id === "otagh-atr") ?? rooms[0];

export default function OtaghAtrPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <RoomDetail room={room} />
      </main>
      <SiteFooter />
    </>
  );
}
