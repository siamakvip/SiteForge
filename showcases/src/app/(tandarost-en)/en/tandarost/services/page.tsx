import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap } from "@/sites/tandarost/content.en";
import { ServicesTabs, SiteFooter, SiteNav } from "@/sites/tandarost/components.en";

export const metadata: Metadata = pageMetaMap.services;

export default function ServicesPage() {
  return (
    <>
      <SiteNav />
      <main id="tnd-main">
        <section className="u-container" style={{ paddingBottom: 0 }}>
          <div className="sec-head">
            <span className="kicker">Services</span>
            <h1>Five specialties, one record</h1>
            <p className="lead" style={{ marginTop: 12 }}>
              For every service, the fee and the scope of work are known in advance. If you cannot
              decide between services, ask reception; we will direct you to the right one if it is
              needed, and say so plainly if it is not.
            </p>
          </div>
          <ServicesTabs />
        </section>

        <section className="u-container">
          <div className="info-note">
            Every service with a fixed price has its price written on this page; services that vary
            by area or by the laboratory fee list are stated in writing at reception before they
            start. The full tariffs are on the{" "}
            <Link href="/en/tandarost/faq-tarife/">FAQ &amp; fees page</Link>.
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
