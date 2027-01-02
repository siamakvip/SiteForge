import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { cars, featuredIds, pageMetaMap, services, steps } from "@/sites/arian-motors/content.en";
import { CarRow, CtaBand, HomeHero, SiteFooter, SiteNav } from "@/sites/arian-motors/components.en";

export const metadata: Metadata = pageMetaMap.home;

export default function HomePage() {
  const featured = featuredIds
    .map((id) => cars.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <>
      <SiteNav />
      <main>
        <HomeHero />

        <section className="u-container">
          <div className="sec-head">
            <h2>This week's test sheets</h2>
            <Link href="/en/arian-motors/inventory/">Full inventory list</Link>
          </div>
          <div>
            {featured.map((c, i) => (
              <Reveal key={c.id} delay={i * 50}>
                <CarRow car={c} />
              </Reveal>
            ))}
          </div>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 14 }}>
            For every car, the full test sheet — specification table, the 180-checkpoint result and the
            service history — can be read at the gallery.
          </p>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>From first viewing to paperwork, in four steps</h2>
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
          <div className="sec-head">
            <h2>What the gallery handles</h2>
            <Link href="/en/arian-motors/khadamat/">Service fee table</Link>
          </div>
          <div className="svc-grid">
            {services.map((s, i) => (
              <Reveal key={s.title} delay={i * 50}>
                <div className="svc">
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <CtaBand
          title="Trading in your current car?"
          text="Enter the model, year and mileage to see the rule-based acceptance range, then book an in-person appraisal."
          href="/en/arian-motors/trade/"
          label="Estimate the trade-in range"
        />
      </main>
      <SiteFooter />
    </>
  );
}
