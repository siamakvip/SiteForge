import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { contact, pageMetaMap } from "@/sites/lissan-ai/content.fa";
import { ContactForm, SiteFooter, SiteNav } from "@/sites/lissan-ai/components.fa";

export const metadata: Metadata = pageMeta({
  site: "Lissan AI",
  ...pageMetaMap.contact,
  lang: "fa",
});

export default function ContactFaPage() {
  return (
    <>
      <SiteNav active="contact" />
      <main>
        <header className="u-container" style={{ paddingTop: "clamp(40px, 6vw, 72px)" }}>
          <h1>تماس</h1>
          <p className="lead" style={{ marginTop: 14 }}>
            {contact.lead}
          </p>
        </header>

        <section className="u-container first">
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
                <dt>ایمیل</dt>
                <dd>
                  <a className="inline-link" dir="ltr" href={`mailto:${contact.email}`}>
                    {contact.email}
                  </a>
                </dd>
                <dt>زمان پاسخ</dt>
                <dd>{contact.responseNote}</dd>
              </dl>
              <h3 style={{ marginTop: 28 }}>{contact.infoTitle}</h3>
              <ul className="limits-list" style={{ marginTop: 10 }}>
                {contact.infoItems.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <ContactForm />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
