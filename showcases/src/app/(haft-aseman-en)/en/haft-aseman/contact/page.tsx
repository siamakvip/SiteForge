import type { Metadata } from "next";
import { contactIntro, offices, pageMetaMap } from "@/sites/haft-aseman/content.en";
import { ContactForm, OfficeCard, SiteFooter, SiteNav } from "@/sites/haft-aseman/components.en";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactEnPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <p className="kick">{contactIntro.kick}</p>
          <h1>{contactIntro.title}</h1>
          <p className="lead" style={{ marginTop: 10 }}>
            {contactIntro.lead}
          </p>
        </div>

        <section className="u-container sec-tight split" style={{ paddingBottom: 64 }}>
          <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
            {offices.map((o) => (
              <OfficeCard key={o.name} o={o} />
            ))}
            <p className="form-hint">
              For viewings of listed properties, call the office covering that district directly; it's faster
              than the form.
            </p>
          </div>
          <div className="visit-wrap">
            <h2>Contact form</h2>
            <p className="lead" style={{ marginTop: 4 }}>
              Pick a topic from the list so your message reaches the right person.
            </p>
            <div style={{ marginTop: 20 }}>
              <ContactForm />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
