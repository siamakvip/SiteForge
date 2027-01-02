import type { Metadata } from "next";
import { Reveal } from "@/lib/ui";
import { aboutStats, experts, pageMetaMap, pricingPolicy, steps } from "@/sites/arian-motors/content.en";
import { SiteFooter, SiteNav } from "@/sites/arian-motors/components.en";

export const metadata: Metadata = pageMetaMap.about;

export default function AboutPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 28px" }}>
          <p className="eyebrow">About Arian Motors</p>
          <h1>A test sheet, not a verbal promise</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Arian Motors has worked on the Tehran–Karaj expressway since 2013; 21 display bays, three
            full-time specialists and a written pricing policy. A buyer of a used or imported car sees
            the full report on every vehicle before paying anything.
          </p>
          <div className="hero-stats cols-3" style={{ maxWidth: 680 }}>
            {aboutStats.map((s) => (
              <div className="stat" key={s.label}>
                <b>{s.value}</b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        <section className="u-container">
          <div className="sec-head">
            <h2>The gallery's specialists</h2>
          </div>
          <div>
            {experts.map((e, i) => (
              <Reveal key={e.name} delay={i * 50}>
                <div className="expert-row">
                  <div className="who">
                    <b>{e.name}</b>
                    <span>{e.role}</span>
                  </div>
                  <p className="note">{e.note}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>A transparent pricing policy</h2>
          </div>
          <div>
            {pricingPolicy.map((p, i) => (
              <div className="policy-row" key={i}>
                <span className="num">0{i + 1}</span>
                <p>{p}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>How a car reaches the display bays</h2>
          </div>
          <div>
            {steps.map((s, i) => (
              <Reveal key={s.num} delay={i * 40}>
                <div className="step">
                  <span className="num">{s.num}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container">
          <figure className="about-img">
            <img
              src="/img/arian/workshop.webp"
              alt="Body and engine inspection in the Arian Motors workshop"
              loading="lazy"
              width={900}
              height={675}
            />
            <figcaption>Inspection workshop — paint gauge and bay inspection</figcaption>
          </figure>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
