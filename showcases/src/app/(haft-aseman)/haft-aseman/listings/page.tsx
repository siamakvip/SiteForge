import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { brand, listingsIntro } from "@/sites/haft-aseman/content";
import { ListingsExplorer, SiteFooter, SiteNav } from "@/sites/haft-aseman/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: "فهرست املاک",
  description:
    "فهرست املاک هفت‌آسمان — الهیه، سعادت‌آباد، زعفرانیه؛ فیلتر منطقه، بودجه، اتاق و نوع ملک با مرتب‌سازی.",
  lang: "fa",
});

export default function ListingsPage() {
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
