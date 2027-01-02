import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { mbr220, meta, nm40 } from "@/sites/sabalan-industry/content.en";
import { MachineSheet, SiteFooter, SiteNav } from "@/sites/sabalan-industry/components.en";

export const metadata: Metadata = pageMeta({
  site: "Sabalan Industry",
  title: meta.mbr.title,
  description: meta.mbr.description,
  lang: "en",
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
              <h2>MBR-220 pricing and lead time</h2>
              <p>Fill in your product, target pack length and line capacity; we send a technical quotation.</p>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link href="/en/sabalan-industry/contact/" className="btn btn-acc">
                Send inquiry
              </Link>
              <Link href="/en/sabalan-industry/products/nam-naghaleh-modular/" className="btn btn-ghost">
                NM-40 spec sheet
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
