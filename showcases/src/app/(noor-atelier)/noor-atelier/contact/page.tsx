import type { Metadata } from "next";
import { contact, pageMetaMap } from "@/sites/noor/content";
import { ContactForm, SiteFooter, SiteNav } from "@/sites/noor/components";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <h1>شروع یک پروژه</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            چند جمله دربارهٔ فضا و خواستهٔ خودتان بنویسید؛ پاسخ کوتاه اما دقیق می‌دهیم.
          </p>
        </div>
        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
                <dt>نشانی</dt>
                <dd>{contact.address}</dd>
                <dt>تلفن</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {contact.phone}
                </dd>
                <dt>ایمیل</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {contact.email}
                </dd>
                <dt>ساعات کاری</dt>
                <dd>{contact.hours}</dd>
              </dl>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 22 }}>
                اولین جلسه در آتلیه، بدون هزینه و بدون تعهد است. نقشه یا عکس‌های فضا اگر داشته باشید، بیاورید؛
                اگر ندارید، اشکالی ندارد.
              </p>
            </div>
            <ContactForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
