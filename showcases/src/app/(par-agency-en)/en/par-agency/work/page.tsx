import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap, works } from "@/sites/par-agency/content.en";
import { SiteFooter, SiteNav, WorkIndex } from "@/sites/par-agency/components.en";

export const metadata: Metadata = pageMetaMap.work;

export default function WorkPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>Work</h1>
          <p className="lead">
            Seven projects across food, fintech and culture. Two campaigns have full case studies;
            the rest live in the Par archive and get unveiled at the brief session. Hover over the
            rows to see each campaign cover.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <WorkIndex items={works} />
          <p className="work-note">
            The floating preview works on desktop only; on mobile, and for users with the “reduce
            motion” setting, each project cover sits inside its own row.
          </p>
        </section>

        <section className="cta-band">
          <div className="u-container">
            <h2>Your next campaign</h2>
            <p>
              If one of these projects looks like what is in your head, fill in the brief form; one
              page, seven fields.
            </p>
            <div className="cta-actions">
              <Link href="/en/par-agency/brief/" className="btn">
                Fill in the brief form
              </Link>
              <Link href="/en/par-agency/services/" className="btn btn-line">
                Services and process
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
