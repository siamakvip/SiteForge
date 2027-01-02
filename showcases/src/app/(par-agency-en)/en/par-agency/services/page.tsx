import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMetaMap, refusals, services, steps } from "@/sites/par-agency/content.en";
import { SiteFooter, SiteNav } from "@/sites/par-agency/components.en";

export const metadata: Metadata = pageMetaMap.services;

export default function ServicesPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>Services</h1>
          <p className="lead">
            Four services, all built around a single idea. What we do not sell: a “content package”
            with no idea in it, and endless consulting.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none", paddingTop: 0 }}>
          <div className="svc-index">
            {services.map((s, i) => (
              <Reveal key={s.title} delay={i * 50}>
                <div className="svc-row">
                  <span className="svc-num">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="process-band">
          <div className="u-container">
            <div className="sec-head">
              <h2>The five-step process</h2>
              <span className="sec-link">We skip no step; the first one gets the most time</span>
            </div>
            {steps.map((s, i) => (
              <Reveal key={s.title} delay={i * 40}>
                <div className="step">
                  <span className="step-num">{String(i + 1).padStart(2, "0")}</span>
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
            <h2>What we say no to</h2>
          </div>
          <div className="refusal">
            <ul>
              {refusals.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
          <p className="fine-note">
            A refusal is an answer too; a short email, no ceremony. It saves both sides their time.
          </p>
          <Link href="/en/par-agency/brief/" className="btn btn-solid" style={{ marginTop: 26 }}>
            Brief form
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
