import type { Metadata } from "next";
import Link from "next/link";
import { contact, pageMetaMap, sponsors, venue } from "@/sites/reshteh-conf/content.en";
import { SiteFooter, SiteNav, SponsorForm } from "@/sites/reshteh-conf/components.en";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 28px" }}>
          <span className="sec-label">Secretariat and sponsors</span>
          <h1>Contact</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Start here for ticket and scholarship questions, or to take a sponsorship tier; the
            secretariat replies during office hours.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="contact-grid">
            <div>
              <h2 style={{ marginBottom: 6 }}>The conference secretariat</h2>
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
                <dt>Office hours</dt>
                <dd>{contact.hours}</dd>
                <dt>Event venue</dt>
                <dd>{venue.name}</dd>
              </dl>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 22 }}>
                To apply for a student scholarship, write two or three short sentences about your
                project and use the same email; the program committee does the review.
              </p>
            </div>
            <div>
              <h2 style={{ marginBottom: 6 }}>Sponsorship request</h2>
              <SponsorForm />
            </div>
          </div>
        </section>

        <section className="u-container" style={{ borderBottom: "none" }}>
          <div className="sec-head">
            <h2>Sponsorship tiers</h2>
          </div>
          <div className="pack-list">
            {sponsors.packages.map((p) => (
              <div className="pack-row" key={p.name}>
                <span className="pack-name">{p.name}</span>
                <span className="pack-price">{p.price}</span>
                <span className="pack-note">{p.note}</span>
              </div>
            ))}
          </div>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 18 }}>
            Fourth-edition supporters to date: {sponsors.list.join(", ")}. The final sponsor list is
            published two weeks before the conference.
          </p>
          <div style={{ marginTop: 24 }}>
            <Link href="/en/reshteh-conf/ticket/" className="btn btn-accent">
              Buy a ticket
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
