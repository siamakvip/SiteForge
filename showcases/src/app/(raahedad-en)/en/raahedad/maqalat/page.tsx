import type { Metadata } from "next";
import { maqalat, pageMetaMap } from "@/sites/raahedad/content.en";
import { MaqalatIndex, SiteFooter, SiteNav } from "@/sites/raahedad/components.en";

export const metadata: Metadata = pageMetaMap.maqalat;

export default function MaqalatPage() {
  return (
    <>
      <SiteNav />
      <main id="rd-main">
        <div className="u-container page-head">
          <p className="kicker">
            <b>{maqalat.length} notes</b>
            <span>Written from real case files, anonymised</span>
          </p>
          <h1>Legal Notes</h1>
          <p className="lead">
            Short, practical notes drawn from the institute's case files; no promises and no ceremonies.
            A note does not replace advice, but it clears the ground before the meeting.
          </p>
        </div>

        <section style={{ borderTop: 0, paddingTop: "clamp(24px,4vw,44px)" }}>
          <div className="u-container">
            <MaqalatIndex />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
