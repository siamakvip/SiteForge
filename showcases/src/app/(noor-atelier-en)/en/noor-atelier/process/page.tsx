import type { Metadata } from "next";
import { Reveal } from "@/lib/ui";
import { pageMetaMap, processSteps } from "@/sites/noor/content.en";
import { SiteFooter, SiteNav } from "@/sites/noor/components.en";

export const metadata: Metadata = pageMetaMap.process;

export default function ProcessPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <h1>Our process</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Five steps. We skip none of them; the first one takes the most time.
          </p>
        </div>
        <section className="u-container" style={{ borderTop: "none" }}>
          <div>
            {processSteps.map((s, i) => (
              <Reveal key={s.num} delay={i * 50}>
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
          <p>
            To see what each step produces, read the story of <a href="/en/noor-atelier/projects/khaneh-darvazeh/" style={{ color: "var(--accent)" }}>Darvazeh House</a>.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
