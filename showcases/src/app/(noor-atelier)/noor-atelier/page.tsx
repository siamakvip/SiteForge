import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { manifest, pageMetaMap, services } from "@/sites/noor/content";
import { Hero, ProjectIndex, SiteFooter, SiteNav } from "@/sites/noor/components";

export const metadata: Metadata = pageMetaMap.home;

export default function HomePage() {
  return (
    <>
      <SiteNav />
      <main>
        <Hero />

        <section className="u-container">
          <div className="sec-head">
            <h2>پروژه‌های انتخابی</h2>
            <Link href="/noor-atelier/projects/" style={{ color: "var(--accent)", fontSize: 14 }}>
              ایندکس کامل
            </Link>
          </div>
          <ProjectIndex />
        </section>

        <section className="manifest">
          <div className="u-container">
            <Reveal>
              <blockquote>
                {manifest.quote}
                <cite>— {manifest.cite}</cite>
              </blockquote>
            </Reveal>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>چه کاری از ما برمی‌آید</h2>
          </div>
          <div className="svc-grid">
            {services.map((s, i) => (
              <Reveal key={s.title} delay={i * 60}>
                <div className="svc">
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
