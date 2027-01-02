import type { Metadata } from "next";
import { contact, pageMetaMap } from "@/sites/tandarost/content.en";
import { ContactForm, SiteFooter, SiteNav } from "@/sites/tandarost/components.en";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main id="tnd-main">
        <section className="u-container" style={{ paddingBottom: 0 }}>
          <div className="sec-head">
            <span className="kicker">Contact</span>
            <h1>Reception and ways to reach us</h1>
            <p className="lead" style={{ marginTop: 12 }}>
              For appointments, use the &ldquo;Book an appointment&rdquo; page — it is faster. For
              everything else, the phone and the message form are at your service.
            </p>
          </div>
        </section>

        <section className="u-container" style={{ paddingTop: 24 }}>
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
                <dt>Address</dt>
                <dd>{contact.address}</dd>
                <dt>Reception phone</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {contact.phone}
                </dd>
                <dt>Email</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {contact.email}
                </dd>
                <dt>Opening hours</dt>
                <dd>{contact.hours}</dd>
                <dt>Laboratory</dt>
                <dd>{contact.labHours}</dd>
                <dt>Access</dt>
                <dd>{contact.parking}</dd>
              </dl>
              <p className="muted-note" style={{ marginTop: 20, maxWidth: "54ch" }}>
                For a lab-results review or a booking change, a phone call is faster than the form.
                Outside opening hours, leave a message; we reply within one business day.
              </p>
            </div>
            <ContactForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
