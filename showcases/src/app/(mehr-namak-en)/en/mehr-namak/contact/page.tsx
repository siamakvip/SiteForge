import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { branches, brand, contact, pageMetaMap } from "@/sites/mehr-namak/content.en";
import { ContactForm, SiteFooter, SiteNav } from "@/sites/mehr-namak/components.en";

export const metadata: Metadata = pageMeta({
  site: brand.short,
  ...pageMetaMap.contact,
  lang: "en",
});

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(36px, 6vw, 72px) 0 24px" }}>
          <h1>Contact & Messages</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            For a group booking, a family occasion, or the everyday kind of note; our answers are short but precise.
          </p>
        </div>
        <section className="u-container" style={{ borderTop: "none", paddingBottom: "clamp(48px, 8vw, 96px)" }}>
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
                {branches.map((b) => (
                  <div key={b.id}>
                    <dt>{b.name} — Address</dt>
                    <dd>{b.address}</dd>
                    <dt>Phone</dt>
                    <dd dir="ltr" style={{ textAlign: "start" }}>
                      <a href={`tel:${b.phoneTel}`}>{b.phoneDisplay}</a>
                    </dd>
                    <dt>Opening hours</dt>
                    <dd>{b.hours.map((r) => `${r.label} ${r.span}`).join("; ")}</dd>
                  </div>
                ))}
                <dt>Email</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  <a href={`mailto:${contact.email}`}>{contact.email}</a>
                </dd>
              </dl>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 22 }}>{contact.note}</p>
            </div>
            <ContactForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
