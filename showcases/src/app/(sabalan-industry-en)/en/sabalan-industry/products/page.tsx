import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { meta, machineIndexNote } from "@/sites/sabalan-industry/content.en";
import { MachineIndex, SiteFooter, SiteNav } from "@/sites/sabalan-industry/components.en";

export const metadata: Metadata = pageMeta({
  site: "Sabalan Industry",
  title: meta.products.title,
  description: meta.products.description,
  lang: "en",
});

export default function ProductsPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container" style={{ padding: "clamp(40px,7vw,72px) 0 8px" }}>
          <h1>Machines & equipment</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Six machine series in three categories; filter by category, industry and capacity to reach the series closest to your line.
          </p>
        </div>
        <section className="u-container sec">
          <MachineIndex withFilters />
          <p className="mrow-note">{machineIndexNote}</p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
