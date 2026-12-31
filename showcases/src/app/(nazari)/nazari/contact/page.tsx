import type { Metadata } from "next";
import Link from "next/link";
import { NewsletterForm, SiteFooter, SiteNav } from "@/sites/nazari/components";
import { contactInfo, pageMetaMap } from "@/sites/nazari/content";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <header className="u-container page-head">
          <h1>Contact</h1>
          <p className="lead" style={{ marginTop: 16 }}>
            The studio answers its own email, usually within two days.
          </p>
        </header>

        <section className="u-container detail-body" aria-label="Contact details and notes signup">
          <div>
            <dl className="spec">
              <div className="spec-row">
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${contactInfo.email}`}>{contactInfo.email}</a>
                </dd>
              </div>
              <div className="spec-row">
                <dt>Studio</dt>
                <dd>{contactInfo.city}</dd>
              </div>
              <div className="spec-row">
                <dt>Hours</dt>
                <dd>{contactInfo.hours}</dd>
              </div>
              <div className="spec-row">
                <dt>Representation</dt>
                <dd>{contactInfo.representation}</dd>
              </div>
              <div className="spec-row">
                <dt>Prints</dt>
                <dd>
                  <Link href="/nazari/prints/">Inquiry form</Link>
                </dd>
              </div>
            </dl>
          </div>
          <div>
            <h2>Notes</h2>
            <p style={{ marginTop: 10, marginBottom: 20 }}>{contactInfo.newsletterLead}</p>
            <NewsletterForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
