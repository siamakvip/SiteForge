import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { meta, contact } from "@/sites/sabalan-industry/content.en";
import { QuoteForm, SiteFooter, SiteNav } from "@/sites/sabalan-industry/components.en";

export const metadata: Metadata = pageMeta({
  site: "Sabalan Industry",
  title: meta.contact.title,
  description: meta.contact.description,
  lang: "en",
});

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container" style={{ padding: "clamp(40px,7vw,72px) 0 8px" }}>
          <h1>Technical inquiry</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Tell us the product, target capacity and hall size; we reply with a tracking code and attach a first
            line layout when needed.
          </p>
        </div>

        <section className="u-container sec" style={{ borderTop: "none" }}>
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
                <dt>Factory address</dt>
                <dd>{contact.address}</dd>
                <dt>Phone</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {contact.phone}
                </dd>
                <dt>Email</dt>
                <dd dir="ltr" style={{ textAlign: "start" }} className="mono">
                  {contact.email}
                </dd>
                <dt>Working hours</dt>
                <dd>{contact.hours}</dd>
              </dl>
              <div className="tour">{contact.tour}</div>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 18 }}>
                For spare-part inquiries, quote the part code stamped on the machine; the answer comes the same day.
              </p>
            </div>
            <QuoteForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
