import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { RiskNote, SiteFooter, SiteNav } from "@/sites/sarmaye-negar/components.en";
import { brand, feeModel, pageMetaMap, services } from "@/sites/sarmaye-negar/content.en";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: pageMetaMap.khadamat.title,
  description: pageMetaMap.khadamat.description,
  lang: "en",
});

export default function KhadamatPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 26px" }}>
          <h1>Services</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Four services, with written boundaries. For each one we say precisely what we do and
            what we don't; the boundaries are part of the contract, not advertising copy.
          </p>
        </div>

        <section className="no-line u-container" style={{ paddingTop: 26, paddingBottom: 0 }}>
          <RiskNote />
          <div style={{ height: 26 }} />
        </section>

        <section className="no-line u-container">
          {services.map((s, i) => (
            <Reveal key={s.slug}>
              <article className="svc-block" style={i === 0 ? { borderTop: 0, paddingTop: 0 } : undefined}>
                <div className="svc-block-head">
                  <span className="num">{s.num}</span>
                  <h2>{s.title}</h2>
                  <p className="deliverable">Deliverable: {s.deliverable}</p>
                </div>
                <div className="svc-block-body">
                  <p>{s.text}</p>
                  <div className="dodont">
                    <div>
                      <h3>What we do</h3>
                      <ul>
                        {s.do.map((d) => (
                          <li key={d}>{d}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="dont">
                      <h3>What we don't do</h3>
                      <ul>
                        {s.dont.map((d) => (
                          <li key={d}>{d}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </section>

        <section className="u-container">
          <h2>{feeModel.title}</h2>
          <ul style={{ marginTop: 16, maxWidth: 760 }}>
            {feeModel.lines.map((l) => (
              <li
                key={l}
                style={{
                  listStyle: "none",
                  padding: "10px 0 10px 18px",
                  position: "relative",
                  borderBottom: "1px solid var(--line)",
                  fontSize: 15,
                }}
              >
                <span aria-hidden="true" style={{ position: "absolute", insetInlineStart: 0, color: "var(--accent)" }}>
                  —
                </span>
                {l}
              </li>
            ))}
          </ul>
          <p style={{ marginTop: 20 }}>
            If you are not sure which service fits your situation, the first free session is
            exactly where that gets decided.
          </p>
          <div style={{ display: "flex", gap: 12, marginTop: 20, flexWrap: "wrap" }}>
            <Link href="/en/sarmaye-negar/contact/" className="btn btn-solid">
              Request the first session
            </Link>
            <Link href="/en/sarmaye-negar/didgahha/" className="btn btn-line">
              Read the reports
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
