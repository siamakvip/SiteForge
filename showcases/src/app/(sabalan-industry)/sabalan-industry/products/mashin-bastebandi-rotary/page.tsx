import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { mbr220, meta, nm40 } from "@/sites/sabalan-industry/content";
import { MachineSheet, SiteFooter, SiteNav } from "@/sites/sabalan-industry/components";

export const metadata: Metadata = pageMeta({
  site: "صنعت‌گستر سبلان",
  title: meta.mbr.title,
  description: meta.mbr.description,
  lang: "fa",
  ogImage: mbr220.img,
});

export default function Mbr220Page() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <MachineSheet d={mbr220} />
        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>استعلام قیمت و زمان تحویل MBR-220</h2>
              <p>محصول، طول بستهٔ هدف و ظرفیت خط را در فرم بنویسید؛ پیش‌فاکتور فنی می‌فرستیم.</p>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link href="/sabalan-industry/contact/" className="btn btn-acc">
                ثبت استعلام
              </Link>
              <Link href="/sabalan-industry/products/nam-naghaleh-modular/" className="btn btn-ghost">
                برگهٔ فنی NM-40
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
