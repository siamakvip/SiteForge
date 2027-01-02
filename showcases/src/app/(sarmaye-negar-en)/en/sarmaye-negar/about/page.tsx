import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { RiskNote, SiteFooter, SiteNav } from "@/sites/sarmaye-negar/components.en";
import { about, brand, pageMetaMap } from "@/sites/sarmaye-negar/content.en";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: pageMetaMap.about.title,
  description: pageMetaMap.about.description,
  lang: "en",
});

export default function AboutPage() {
  return (
    <>
      <SiteNav />
      <main>
        <section className="manifest no-line">
          <div className="u-container" style={{ padding: "clamp(44px,8vw,96px) 0" }}>
            <Reveal>
              <p className="kicker" style={{ color: "rgba(246,244,238,0.66)" }}>
                {about.manifestTitle}
              </p>
              <blockquote>
                “We have nothing to sell; that alone removes our only <b>conflict of interest</b>.”
              </blockquote>
              <cite>— {brand.name}, since autumn {brand.since}</cite>
            </Reveal>
          </div>
        </section>

        <section className="u-container">
          <div className="about-cols">
            <div>
              <h2>{about.methodologyTitle}</h2>
              <div style={{ marginTop: 14 }}>
                {about.methodology.map((p) => (
                  <p key={p} style={{ marginBottom: 12, fontSize: 15 }}>
                    {p}
                  </p>
                ))}
              </div>
              <p style={{ marginTop: 18, color: "var(--muted)", fontSize: 14 }}>{about.sinceNote}</p>
            </div>
            <div>
              <h2>{about.ethicsTitle}</h2>
              <ul className="ethics" style={{ marginTop: 14 }}>
                {about.ethics.map((e, i) => (
                  <li key={e}>
                    <span className="no">{String(i + 1).padStart(2, "0")}</span>
                    <span>{e}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="u-container">
          <div className="duo">
            <div>
              <h2>Continue the conversation</h2>
              <p style={{ marginTop: 12 }}>
                If our boundaries fit your situation, the first session is one hour, free of
                charge and without commitment. If you would rather keep reading, the report index
                is open.
              </p>
              <div style={{ display: "flex", gap: 12, marginTop: 20, flexWrap: "wrap" }}>
                <Link href="/en/sarmaye-negar/contact/" className="btn btn-solid">
                  Request the first session
                </Link>
                <Link href="/en/sarmaye-negar/didgahha/" className="btn btn-line">
                  The Perspectives index
                </Link>
              </div>
            </div>
            <RiskNote />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
