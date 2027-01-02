import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap, speakers, tracks } from "@/sites/reshteh-conf/content.en";
import { SpeakerList, SiteFooter, SiteNav } from "@/sites/reshteh-conf/components.en";

export const metadata: Metadata = pageMetaMap.speakers;

export default function SpeakersPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 28px" }}>
          <span className="sec-label">{`${speakers.length} speakers in ${tracks.length} tracks`}</span>
          <h1>Speakers</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            The people coming to the Reshteh stage this year; from the factory floor and the
            assembly shop to product design and on-device models. Filter by track.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none", paddingBottom: 56 }}>
          <SpeakerList />
        </section>

        <section className="cta-band" style={{ borderBottom: "none" }}>
          <div className="u-container">
            <h2>Follow the sessions in the calendar</h2>
            <p className="lead">
              Every session's time and hall are in the three-day calendar; each row opens the full
              details.
            </p>
            <div className="hero-cta">
              <Link href="/en/reshteh-conf/schedule/" className="btn btn-accent">
                Open the session calendar
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
