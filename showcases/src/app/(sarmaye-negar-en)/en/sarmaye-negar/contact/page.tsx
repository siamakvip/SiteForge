import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import {
  ConsultForm,
  RiskNote,
  SessionList,
  SiteFooter,
  SiteNav,
} from "@/sites/sarmaye-negar/components.en";
import { brand, contact, pageMetaMap } from "@/sites/sarmaye-negar/content.en";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: pageMetaMap.contact.title,
  description: pageMetaMap.contact.description,
  lang: "en",
});

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 26px" }}>
          <h1>Contact and session request</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            The first session is one hour, free of charge and without commitment. Fill in the
            form; you receive a tracking code immediately and we call within two business days to
            arrange it.
          </p>
        </div>

        <section className="no-line u-container">
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
                <dt>Office address</dt>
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
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 22, maxWidth: "44ch" }}>
                {contact.freeNote}
              </p>
              <div style={{ marginTop: 24 }}>
                <RiskNote />
              </div>
            </div>
            <div>
              <ConsultForm />
            </div>
          </div>
          <SessionList />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
