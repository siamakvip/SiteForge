import type { Metadata } from "next";
import { Reveal } from "@/lib/ui";
import { pageMetaMap, processSteps } from "@/sites/noor/content";
import { SiteFooter, SiteNav } from "@/sites/noor/components";

export const metadata: Metadata = pageMetaMap.process;

export default function ProcessPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <h1>فرآیند ما</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            پنج مرحله. هیچ مرحله‌ای را نمی‌پرانیم؛ بیشترین وقت، مرحلهٔ اول است.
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
            برای دیدن خروجی هر مرحله، روایت <a href="/noor-atelier/projects/khaneh-darvazeh/" style={{ color: "var(--accent)" }}>خانهٔ دروازه</a> را بخوانید.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
