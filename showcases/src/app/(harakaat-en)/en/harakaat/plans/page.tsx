import type { Metadata } from "next";
import { PlanCompare, SiteFooter, SiteNav } from "@/sites/harakaat/components.en";
import { pageMetaMap } from "@/sites/harakaat/content.en";

export const metadata: Metadata = pageMetaMap.plans;

export default function PlansPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container no-line">
          <h1>Membership plans</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Three monthly plans; all of them include online slot booking. On the eight-session and
            unlimited plans, the first month starts with an assessment and movement-analysis
            session.
          </p>
        </section>

        <section className="u-container no-line">
          <PlanCompare />
        </section>

        <section className="cta-band">
          <div className="u-container">
            <h2>Train first, then pick a plan</h2>
            <p className="lead" style={{ marginTop: 10 }}>
              Do the free trial session before buying any plan; with a sense of your own level and
              the tone of the class, the choice gets sharper.
            </p>
            <div className="hero-cta">
              <a href="/en/harakaat/contact/" className="btn btn-solid">
                Book a trial session
              </a>
              <a href="/en/harakaat/schedule/" className="btn btn-line">
                See the weekly schedule
              </a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
