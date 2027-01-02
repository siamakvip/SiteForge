import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { brand, contact, pageMetaMap } from "@/sites/ravand-academy/content.en";
import { AdvisorForm, SiteFooter, SiteNav } from "@/sites/ravand-academy/components.en";

export const metadata: Metadata = pageMeta({
  site: "Ravand Academy",
  ...pageMetaMap.contact,
  lang: "en",
});

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main>
        <header className="u-container page-head">
          <p className="kicker">Twenty minutes by phone, free</p>
          <h1>Track advising</h1>
          <p className="lead">{contact.lead}</p>
        </header>

        <section style={{ paddingBottom: "clamp(40px, 7vw, 84px)" }}>
          <div className="u-container contact-grid">
            <div>
              <dl className="contact-info">
                <dt>Email</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  <a href={`mailto:${brand.email}`} style={{ textDecoration: "none" }}>
                    {brand.email}
                  </a>
                </dd>
                <dt>Reply hours</dt>
                <dd>{brand.hours}</dd>
              </dl>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 22 }}>
                {contact.afterNote}
              </p>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 12 }}>
                For general questions about the courses, check the{" "}
                <Link href="/en/ravand-academy/faq/" style={{ color: "var(--ink)" }}>
                  FAQ
                </Link>{" "}
                page first; your answer may already be there.
              </p>
            </div>
            <AdvisorForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
