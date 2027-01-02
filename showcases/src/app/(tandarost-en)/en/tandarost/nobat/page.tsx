import type { Metadata } from "next";
import Link from "next/link";
import { contact, pageMetaMap } from "@/sites/tandarost/content.en";
import { NobatApp, SiteFooter, SiteNav } from "@/sites/tandarost/components.en";

export const metadata: Metadata = pageMetaMap.nobat;

export default function NobatPage() {
  return (
    <>
      <SiteNav />
      <main id="tnd-main">
        <section className="u-container" style={{ paddingBottom: 0 }}>
          <div className="sec-head">
            <span className="kicker">Online booking</span>
            <h1>Three steps to an appointment</h1>
            <p className="lead" style={{ marginTop: 12 }}>
              Choose a specialty, see the doctors of that service, and pick a day and time from the
              two-week calendar. Each doctor&rsquo;s consultation fee is written before you choose.
            </p>
          </div>
        </section>

        <section className="u-container" style={{ paddingTop: 20 }}>
          <NobatApp />
        </section>

        <section className="u-container">
          <div className="info-note">
            You can cancel up to 24 hours in advance, from the &ldquo;My appointments&rdquo; section
            or by calling {contact.phone}. If you cancel later than that, booking in the same week
            becomes harder for you — the closed slot was another patient&rsquo;s chance.
          </div>
          <p className="tiny-note">
            Prefer to book by phone? Reception answers Saturday to Wednesday from 8 am to 8 pm and
            on Thursdays until 1 pm. The{" "}
            <Link href="/en/tandarost/faq-tarife/">FAQ &amp; fees page</Link> is also worth reading
            before your visit.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
