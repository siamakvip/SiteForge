import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap } from "@/sites/raahedad/content.en";
import { SiteFooter, SiteNav, VokalaTable, VokalaTabs } from "@/sites/raahedad/components.en";

export const metadata: Metadata = pageMetaMap.vokala;

export default function VokalaPage() {
  return (
    <>
      <SiteNav />
      <main id="rd-main">
        <div className="u-container page-head">
          <p className="kicker">
            <b>8 lawyers</b>
            <span>The institute's official directory; the experience column is sortable</span>
          </p>
          <h1>Lawyers &amp; Consultants</h1>
          <p className="lead">
            Every case is led by one responsible lawyer; see each member's practice area and experience
            in the table below, and sort the experience column to read the list in the order you prefer.
          </p>
        </div>

        <section style={{ borderTop: 0, paddingTop: "clamp(24px,4vw,44px)" }}>
          <div className="u-container">
            <VokalaTable />
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">01</span>
              <h2>Two lawyers, up close</h2>
            </div>
            <p className="lead" style={{ marginBottom: 22 }}>
              The heads of the two core practices; each set of details sits in its own tab.
            </p>
            <VokalaTabs />
            <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 20 }}>
              Meeting any of the members is possible at the first meeting; before you sign an engagement
              letter, you talk with the lawyer who will run your case.
            </p>
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">02</span>
              <h2>How the lawyer for your case is chosen</h2>
            </div>
            <p>
              By subject matter, caseload and level of risk; if a matter falls between two practices, two
              lawyers work on it and the fee remains that of a single package. This method is announced at
              the first meeting, in writing.
            </p>
            <div style={{ marginTop: 18 }}>
              <Link href="/en/raahedad/moshavere/" className="btn btn-solid">
                Book the first meeting
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
