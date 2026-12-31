import type { Metadata } from "next";
import { brand, contactCopy, pageMetaMap } from "@/sites/taskban/content";
import { ContactForm, SiteFooter, SiteNav } from "@/sites/taskban/components";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>{contactCopy.head}</h1>
          <p className="lead">{contactCopy.lead}</p>
        </div>

        <section className="u-container" style={{ borderTop: 0, paddingTop: 12, paddingBottom: "clamp(44px, 7vw, 84px)" }}>
          <div className="contact-grid">
            <div>
              <dl className="c-info">
                <dt>ایمیل</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {brand.email}
                </dd>
                <dt>تلفن</dt>
                <dd>{brand.phone}</dd>
                <dt>نشانی</dt>
                <dd>{brand.address}</dd>
                <dt>ساعات پشتیبانی</dt>
                <dd>{brand.hours}</dd>
              </dl>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 22 }}>
                برای سؤال‌های فنی سریع، همین فرم را پر کنید و موضوع را «پشتیبانی فنی» بگذارید؛
                پاسخ‌ها با کد پیگیری به ایمیل شما می‌آید.
              </p>
            </div>
            <div className="c-card">
              <ContactForm />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
