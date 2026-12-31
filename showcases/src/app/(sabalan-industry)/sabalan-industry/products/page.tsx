import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { meta, machineIndexNote } from "@/sites/sabalan-industry/content";
import { MachineIndex, SiteFooter, SiteNav } from "@/sites/sabalan-industry/components";

export const metadata: Metadata = pageMeta({
  site: "صنعت‌گستر سبلان",
  title: meta.products.title,
  description: meta.products.description,
  lang: "fa",
});

export default function ProductsPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container" style={{ padding: "clamp(40px,7vw,72px) 0 8px" }}>
          <h1>ماشین‌آلات و تجهیزات</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            شش سری دستگاه در سه دسته؛ با فیلتر دسته، صنعت و ظرفیت به سری نزدیک به خط خودتان برسید.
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
