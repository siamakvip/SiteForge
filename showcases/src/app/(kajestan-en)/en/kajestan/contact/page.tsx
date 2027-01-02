import type { Metadata } from "next";
import { contact, pageMetaMap } from "@/sites/kajestan/content.en";
import { ContactForm, SiteFooter, SiteNav } from "@/sites/kajestan/components.en";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container" style={{ paddingTop: "clamp(28px, 5vw, 56px)" }}>
          <p className="kicker">There is always someone at reception</p>
          <h1>Contact and directions</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Read this page before you set off; the last three kilometres are a forest road, and
            navigation apps sometimes send you to the neighbouring farm.
          </p>
        </section>

        <section className="u-container">
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
                <div>
                  <dt>Address</dt>
                  <dd>{contact.address}</dd>
                </div>
                <div>
                  <dt>Reception phone</dt>
                  <dd>
                    <a href="tel:+981144263310">{contact.phone}</a>
                    {" / "}
                    <a href="tel:+989113452760">{contact.mobile}</a>
                  </dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>
                    <a href={`mailto:${contact.email}`}>{contact.email}</a>
                  </dd>
                </div>
                <div>
                  <dt>Hours</dt>
                  <dd>{contact.reception}</dd>
                </div>
              </dl>

              {contact.routes.map((r) => (
                <div className="route-card" key={r.title}>
                  <h3>{r.title}</h3>
                  <p>{r.text}</p>
                </div>
              ))}

              <p className="map-note">{contact.mapNote}</p>
            </div>

            <div>
              <h2 style={{ marginBottom: 14 }}>Send reception a message</h2>
              <ContactForm />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
