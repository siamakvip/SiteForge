import type { Metadata } from "next";
import { pageMetaMap, rooms } from "@/sites/kajestan/content";
import { RoomDetail, SiteFooter, SiteNav } from "@/sites/kajestan/components";

export const metadata: Metadata = pageMetaMap.baran;

const room = rooms.find((r) => r.id === "otagh-dorrahe-baran") ?? rooms[1];

export default function OtaghDorraheBaranPage() {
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
