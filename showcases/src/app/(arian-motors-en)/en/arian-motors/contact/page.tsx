import type { Metadata } from "next";
import { contact, pageMetaMap } from "@/sites/arian-motors/content.en";
import { DriveBooking, SiteFooter, SiteNav } from "@/sites/arian-motors/components.en";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 28px" }}>
          <p className="eyebrow">Contact and test-drive booking</p>
          <h1>A test drive on the expressway</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Book your test-drive slot right here; you get a tracking code and final confirmation comes
            over the phone. Walk-in viewing stays open with no appointment.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none", paddingBottom: 96 }}>
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
                <dt>Address</dt>
                <dd>{contact.address}</dd>
                <dt>Office phone</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>{contact.phone}</dd>
                <dt>Test-drive mobile</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>{contact.mobile}</dd>
                <dt>Email</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  <a href="mailto:sales@arian-motors.ir" style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>
                    {contact.email}
                  </a>
                </dd>
                <dt>Opening hours</dt>
                <dd>{contact.hours}</dd>
              </dl>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 22 }}>
                Test drives run on a valid licence with a gallery specialist riding along; the suggested
                route follows the expressway towards the Karaj bridge.
              </p>
            </div>
            <DriveBooking />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
