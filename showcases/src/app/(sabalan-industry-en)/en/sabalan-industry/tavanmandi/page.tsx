import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { Reveal } from "@/lib/ui";
import { meta, capabilities } from "@/sites/sabalan-industry/content.en";
import { CapacityTable, IsoLine, SiteFooter, SiteNav } from "@/sites/sabalan-industry/components.en";

export const metadata: Metadata = pageMeta({
  site: "Sabalan Industry",
  title: meta.tavan.title,
  description: meta.tavan.description,
  lang: "en",
});

export default function TavanmandiPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container" style={{ padding: "clamp(40px,7vw,72px) 0 8px" }}>
          <h1>Engineering capabilities</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            A packaging line is a chain of work: design, fabrication, electrical and control, installation and
            service. The schematic below follows the product across a sample line; hover over each station or
            move between them with the Tab key.
          </p>
        </div>

        <section className="u-container sec" style={{ borderTop: "none" }}>
          <IsoLine />
        </section>

        <section className="u-container sec sec-plain">
          <div className="sec-head">
            <span className="sec-k">01</span>
            <h2>Engineering services</h2>
          </div>
          <div className="cap-grid">
            {capabilities.map((c, i) => (
              <Reveal key={c.title} delay={i * 50}>
                <div className="cap" style={{ height: "100%" }}>
                  <h3>{c.title}</h3>
                  <p>{c.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container sec sec-plain">
          <div className="sec-head">
            <span className="sec-k">02</span>
            <h2>Capacity of installed lines</h2>
          </div>
          <CapacityTable />
        </section>

        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>Where does your line sit on this table?</h2>
              <p>Send a technical inquiry; we review the target capacity and hall size and send a first layout.</p>
            </div>
            <Link href="/en/sabalan-industry/contact/" className="btn btn-acc">
              Send a technical inquiry
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
