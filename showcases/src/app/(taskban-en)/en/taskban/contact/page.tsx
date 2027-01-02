import type { Metadata } from "next";
import { brand, contactCopy, pageMetaMap } from "@/sites/taskban/content.en";
import { ContactForm, SiteFooter, SiteNav } from "@/sites/taskban/components.en";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactEnPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>{contactCopy.head}</h1>
          <p className="lead">{contactCopy.lead}</p>
        </div>

        <section className="u-container" style={{ borderTop: 0, paddingTop: 12, paddingBottom: "clamp(44px, 7vw, 84px)" }}>
          <div className="contact-grid">
            <div>
              <dl className="c-info">
                <dt>Email</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {brand.email}
                </dd>
                <dt>Phone</dt>
                <dd>{brand.phone}</dd>
                <dt>Address</dt>
                <dd>{brand.address}</dd>
                <dt>Support hours</dt>
                <dd>{brand.hours}</dd>
              </dl>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 22 }}>
                For quick technical questions, fill in this form and pick “Technical support” as the
                topic; replies reach your email with a reference code.
              </p>
            </div>
            <div className="c-card">
              <ContactForm />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
