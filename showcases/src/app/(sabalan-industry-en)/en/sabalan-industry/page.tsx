import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { Reveal } from "@/lib/ui";
import { hero, meta, stats, capabilities, machineIndexNote } from "@/sites/sabalan-industry/content.en";
import { Hero, MachineIndex, SiteFooter, SiteNav } from "@/sites/sabalan-industry/components.en";

export const metadata: Metadata = pageMeta({
  site: "Sabalan Industry",
  title: meta.home.title,
  description: meta.home.description,
  lang: "en",
  ogImage: hero.image.src,
});

export default function HomePage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="hero">
          <Hero />
        </section>

        <section className="statstrip">
          <div className="u-container statstrip-in">
            {stats.map((s) => (
              <div key={s.t} className="stat">
                <b>{s.n}</b>
                <span>{s.t}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container sec">
          <div className="sec-head">
            <span className="sec-k">01</span>
            <h2>The current machine series</h2>
            <span className="sec-side">
              <Link href="/en/sabalan-industry/products/">Full machinery filter</Link>
            </span>
          </div>
          <MachineIndex />
          <p className="mrow-note">{machineIndexNote}</p>
        </section>

        <section className="u-container sec sec-plain">
          <div className="sec-head">
            <span className="sec-k">02</span>
            <h2>From drawing to service</h2>
            <span className="sec-side">
              <Link href="/en/sabalan-industry/tavanmandi/">Capabilities page</Link>
            </span>
          </div>
          <div className="cap-grid">
            {capabilities.slice(0, 3).map((c, i) => (
              <Reveal key={c.title} delay={i * 60}>
                <div className="cap" style={{ height: "100%" }}>
                  <span className="cap-k">Step {["one", "two", "three"][i]}</span>
                  <h3>{c.title}</h3>
                  <p>{c.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>Is your current line short on capacity?</h2>
              <p>Send the hall size, product and current rhythm; we reply with a technical proposal and a first layout.</p>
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
