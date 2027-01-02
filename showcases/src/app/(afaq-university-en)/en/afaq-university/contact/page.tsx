import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { contact, pageMetaMap } from "@/sites/afaq-university/content.en";
import { ContactForm, SiteFooter, SiteNav } from "@/sites/afaq-university/components.en";

export const metadata: Metadata = pageMeta({
  site: "Afaq University",
  ...pageMetaMap.contact,
  lang: "en",
});

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>Contact and admissions questions</h1>
          <p className="lead">
            Write your question about admissions, dormitories or programs; the admissions office
            gives short, precise answers.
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
                <dt>Visiting hours</dt>
                <dd>{contact.hours}</dd>
              </dl>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 22 }}>
                In the days around the admissions results, a phone call is answered faster than
                email. To see the campus, the open day on 8 May is listed in the university
                calendar.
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
