import type { Metadata } from "next";
import { contactInfo, pageMetaMap } from "@/sites/harakaat/content.en";
import { SiteFooter, SiteNav, TrialForm } from "@/sites/harakaat/components.en";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container no-line">
          <h1>Trial session</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Once, 45 minutes, free. Fill in the form; we will call within one working day to
            confirm the final time.
          </p>
        </section>

        <section className="u-container no-line">
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
                <dt>Address</dt>
                <dd>{contactInfo.address}</dd>
                <dt>Phone</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {contactInfo.phone}
                </dd>
                <dt>Email</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {contactInfo.email}
                </dd>
                <dt>Hours</dt>
                <dd>{contactInfo.hours}</dd>
              </dl>
              <figure className="fig" style={{ marginTop: 28 }}>
                <img
                  src={contactInfo.image.src}
                  alt={contactInfo.image.alt}
                  loading="lazy"
                  width={900}
                  height={675}
                />
                <figcaption>{contactInfo.image.caption}</figcaption>
              </figure>
            </div>
            <TrialForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
