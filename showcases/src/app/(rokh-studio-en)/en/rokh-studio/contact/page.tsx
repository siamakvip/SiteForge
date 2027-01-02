import type { Metadata } from "next";
import { pageMetaMap, contact } from "@/sites/rokh-studio/content.en";
import { ContactForm, SiteFooter, SiteNav } from "@/sites/rokh-studio/components.en";

export const metadata: Metadata = pageMetaMap.contact;

export default function RokhEnContactPage() {
  return (
    <>
      <SiteNav />
      <main id="rokh-main">
        <div className="u-container pagehead">
          <span className="idx">05 — Contact</span>
          <h1>A new project starts with an index.</h1>
          <p className="lead">
            Write about your business, its audience and your budget range; we reply short and
            specific, and the price range is stated before the second meeting.
          </p>
        </div>

        <section className="u-container">
          <div className="contact-grid">
            <div>
              <dl className="cinfo">
                <dt>Address</dt>
                <dd>{contact.address}</dd>
                <dt>Phone</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {contact.phone}
                </dd>
                <dt>Email</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {contact.email}
                </dd>
                <dt>Office hours</dt>
                <dd>{contact.hours}</dd>
              </dl>
              <p className="cnote">{contact.note}</p>
            </div>
            <ContactForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
