import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { nm40, meta, mbr220 } from "@/sites/sabalan-industry/content";
import { MachineSheet, SiteFooter, SiteNav } from "@/sites/sabalan-industry/components";

export const metadata: Metadata = pageMeta({
  site: "صنعت‌گستر سبلان",
  title: meta.nm.title,
  description: meta.nm.description,
  lang: "fa",
  ogImage: nm40.img,
});

export default function Nm40Page() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <MachineSheet d={nm40} />
        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>برنامه‌ریزی خط با ماژول‌های NM-40</h2>
              <p>طول مسیر، بار بر متر و نقطه‌های تخلیه را بنویسید؛ لِی‌اوت اولیه با استعلام ارسال می‌شود.</p>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link href="/sabalan-industry/contact/" className="btn btn-acc">
                ثبت استعلام
              </Link>
              <Link href="/sabalan-industry/products/mashin-bastebandi-rotary/" className="btn btn-ghost">
                برگهٔ فنی MBR-220
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
