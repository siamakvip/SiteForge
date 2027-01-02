import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap } from "@/sites/raahedad/content.en";
import { HozehAccordion, SiteFooter, SiteNav } from "@/sites/raahedad/components.en";

export const metadata: Metadata = pageMetaMap.hozhHa;

export default function HozhHaPage() {
  return (
    <>
      <SiteNav />
      <main id="rd-main">
        <div className="u-container page-head">
          <p className="kicker">
            <b>Six practice areas</b>
            <span>Two core focuses and four supporting practices</span>
          </p>
          <h1>Practice Areas</h1>
          <p className="lead">
            For each practice we have set out what we do and included an anonymised sample case, so the
            shape of the work is clear. Every heading can also be opened and closed with the keyboard.
          </p>
        </div>

        <section style={{ borderTop: 0 }}>
          <div className="u-container">
            <div className="acc">
              <HozehAccordion />
            </div>
            <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 24 }}>
              The first two practices are the institute's core focuses and have pages of their own; the
              other four are led by the two lawyers specialising in each.
            </p>
          </div>
        </section>

        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>Which practice does your matter belong to</h2>
              <p>If you are not sure, choose “Not sure yet” in the booking form; the first meeting will make it clear.</p>
            </div>
            <Link href="/en/raahedad/moshavere/" className="btn btn-solid">
              Book the first meeting
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
