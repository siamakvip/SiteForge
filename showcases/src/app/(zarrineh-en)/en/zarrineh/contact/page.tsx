import type { Metadata } from "next";
import { contact, pageMetaMap } from "@/sites/zarrineh/content.en";
import { ContactInquiry, SiteFooter, SiteNav } from "@/sites/zarrineh/components.en";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <h1>Contact & today's gold quote</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            {contact.note}
          </p>
        </div>
        <section style={{ borderTop: "none" }}>
          <div className="u-container two-col">
            <div>
              <dl className="contact-info">
                <dt>Address</dt>
                <dd>{contact.address}</dd>
                <dt>Telephone</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {contact.phone}
                </dd>
                <dt>Email</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {contact.email}
                </dd>
                <dt>Working hours</dt>
                <dd>{contact.hours}</dd>
              </dl>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 22 }}>
                For an appraisal of an heirloom, or to book a sketch session, call before you come;
                each bench takes a fixed number of visitors and without an appointment you may have
                to wait.
              </p>
            </div>
            <ContactInquiry />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
