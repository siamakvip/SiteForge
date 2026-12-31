import type { Metadata } from "next";
import { contact, pageMetaMap } from "@/sites/kajestan/content";
import { ContactForm, SiteFooter, SiteNav } from "@/sites/kajestan/components";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container" style={{ paddingTop: "clamp(28px, 5vw, 56px)" }}>
          <p className="kicker">پذیرش همیشه یک نفر دارد</p>
          <h1>تماس و مسیر</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            پیش از مسیر، این صفحه را بخوانید؛ آخرین سه کیلومتر جادهٔ جنگلی است و ناوبری‌ها گاهی
            به مزرعهٔ کناری می‌برند.
          </p>
        </section>

        <section className="u-container">
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
                <div>
                  <dt>نشانی</dt>
                  <dd>{contact.address}</dd>
                </div>
                <div>
                  <dt>تلفن پذیرش</dt>
                  <dd>
                    <a href="tel:+981144263310">{contact.phone}</a>
                    {" / "}
                    <a href="tel:+989113452760">{contact.mobile}</a>
                  </dd>
                </div>
                <div>
                  <dt>ایمیل</dt>
                  <dd>
                    <a href={`mailto:${contact.email}`}>{contact.email}</a>
                  </dd>
                </div>
                <div>
                  <dt>ساعت</dt>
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
              <h2 style={{ marginBottom: 14 }}>پیام به پذیرش</h2>
              <ContactForm />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
