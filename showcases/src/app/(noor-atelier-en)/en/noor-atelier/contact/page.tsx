import type { Metadata } from "next";
import { contact, pageMetaMap } from "@/sites/noor/content.en";
import { ContactForm, SiteFooter, SiteNav } from "@/sites/noor/components.en";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <h1>Start a project</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Write a few sentences about your space and what you need; we answer short but precise.
          </p>
        </div>
        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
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
                <dt>Working hours</dt>
                <dd>{contact.hours}</dd>
              </dl>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 22 }}>
                The first session at the atelier is free and carries no commitment. Bring drawings or photos of
                the space if you have them; if not, that is fine too.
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
