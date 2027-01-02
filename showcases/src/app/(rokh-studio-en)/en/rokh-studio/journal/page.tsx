import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap, journal } from "@/sites/rokh-studio/content.en";
import { SiteFooter, SiteNav } from "@/sites/rokh-studio/components.en";

export const metadata: Metadata = pageMetaMap.journal;

export default function RokhEnJournalPage() {
  return (
    <>
      <SiteNav />
      <main id="rokh-main">
        <div className="u-container pagehead">
          <span className="idx">04 — Journal</span>
          <h1>Notes from the studio.</h1>
          <p className="lead">
            {journal.length} notes are listed here; each carries a number and grows out of a real
            project or a decision made in a meeting.
          </p>
        </div>

        <section className="u-container">
          <div className="jlist">
            {journal.map((j) =>
              j.slug ? (
                <Link
                  className="jrow"
                  key={j.num}
                  href={`/en/rokh-studio/journal/${j.slug}/`}
                  aria-label={`Read the full text: ${j.title}`}
                >
                  <span className="jn">{j.num}</span>
                  <span>
                    <span className="jtitle">{j.title}</span>
                    <span className="jexcerpt">{j.excerpt}</span>
                  </span>
                  <span className="jdate">
                    {j.date}
                    <br />
                    {j.length} — full text
                  </span>
                </Link>
              ) : (
                <div className="jrow" key={j.num}>
                  <span className="jn">{j.num}</span>
                  <span>
                    <span className="jtitle">{j.title}</span>
                    <span className="jexcerpt">{j.excerpt}</span>
                  </span>
                  <span className="jdate">
                    {j.date}
                    <br />
                    {j.length}
                  </span>
                </div>
              ),
            )}
          </div>
          <p className="mono" style={{ marginTop: 14 }}>
            Notes without a link currently carry an excerpt only; their full text is published
            after an in-meeting review.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
