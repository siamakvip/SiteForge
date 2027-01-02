import type { Metadata } from "next";
import { pageMetaMap } from "@/sites/arian-motors/content.en";
import { Inventory, SiteFooter, SiteNav } from "@/sites/arian-motors/components.en";

export const metadata: Metadata = pageMetaMap.inventory;

export default function InventoryPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 28px" }}>
          <p className="eyebrow">Arian Motors inventory — updated weekly</p>
          <h1>The cars on the bays</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Every car carries its listed price, and its test sheet can be read at the gallery. Pick two
            cars to compare and the eight-field table puts them side by side.
          </p>
        </div>
        <section className="u-container" style={{ borderTop: "none", paddingBottom: 96 }}>
          <Inventory />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
