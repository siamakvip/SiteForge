import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { nm40, meta, mbr220 } from "@/sites/sabalan-industry/content.en";
import { MachineSheet, SiteFooter, SiteNav } from "@/sites/sabalan-industry/components.en";

export const metadata: Metadata = pageMeta({
  site: "Sabalan Industry",
  title: meta.nm.title,
  description: meta.nm.description,
  lang: "en",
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
              <h2>Planning a line with NM-40 modules</h2>
              <p>Send the run length, load per metre and discharge points; a first layout is attached to the inquiry reply.</p>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link href="/en/sabalan-industry/contact/" className="btn btn-acc">
                Send inquiry
              </Link>
              <Link href="/en/sabalan-industry/products/mashin-bastebandi-rotary/" className="btn btn-ghost">
                MBR-220 spec sheet
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
