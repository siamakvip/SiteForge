import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { contact, pageMetaMap } from "@/sites/afaq-university/content";
import { ContactForm, SiteFooter, SiteNav } from "@/sites/afaq-university/components";

export const metadata: Metadata = pageMeta({
  site: "دانشگاه آفاق",
  ...pageMetaMap.contact,
  lang: "fa",
});

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>تماس و پرسش پذیرش</h1>
          <p className="lead">
            سؤال دربارهٔ پذیرش، خوابگاه یا رشته‌ها را بنویسید؛ دفتر پذیرش پاسخ کوتاه و دقیق می‌دهد.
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
                <dt>ساعات مراجعه</dt>
                <dd>{contact.hours}</dd>
              </dl>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 22 }}>
                در روزهای نزدیک به اعلام نتایج پذیرش، پاسخ تلفنی سریع‌تر از ایمیل است. برای دیدن
                فضاهای پردیس، روز بازدید ۱۸ اردیبهشت در تقویم دانشگاه آمده است.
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
