import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap, contact } from "@/sites/par-agency/content.en";
import { SiteFooter, SiteNav } from "@/sites/par-agency/components.en";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>Contact</h1>
          <p className="lead">{contact.lead}</p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="contact-grid">
            <dl className="contact-info">
              <dt>Address</dt>
              <dd>{contact.address}</dd>
              <dt>Phone</dt>
              <dd dir="ltr" style={{ textAlign: "start" }}>
                <a href={`tel:${contact.phoneTel}`}>{contact.phone}</a>
              </dd>
              <dt>Email</dt>
              <dd dir="ltr" style={{ textAlign: "start" }}>
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
              </dd>
              <dt>Office hours</dt>
              <dd>{contact.hours}</dd>
              <dt>For printed parcels</dt>
              <dd>{contact.shipping}</dd>
            </dl>
            <div className="contact-side">
              <h2 className="aside-title">Before you call</h2>
              <p>{contact.before}</p>
              <Link href="/en/par-agency/brief/" className="btn btn-solid">
                Go to the brief form
              </Link>
              <p className="fine-note">{contact.media}</p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
