import type { Metadata } from "next";
import Link from "next/link";
import { NewsletterForm, SiteFooter, SiteNav } from "@/sites/nazari/components.fa";
import { contactInfo, pageMetaMap } from "@/sites/nazari/content.fa";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <header className="u-container page-head">
          <h1>تماس</h1>
          <p className="lead" style={{ marginTop: 16 }}>
            استودیو ایمیل‌هایش را خودش پاسخ می‌دهد؛ معمولاً تا دو روز.
          </p>
        </header>

        <section className="u-container detail-body" aria-label="مشخصات تماس و ثبت‌نام یادداشت‌ها">
          <div>
            <dl className="spec">
              <div className="spec-row">
                <dt>ایمیل</dt>
                <dd>
                  <a href={`mailto:${contactInfo.email}`} dir="ltr">
                    {contactInfo.email}
                  </a>
                </dd>
              </div>
              <div className="spec-row">
                <dt>استودیو</dt>
                <dd>{contactInfo.city}</dd>
              </div>
              <div className="spec-row">
                <dt>ساعات</dt>
                <dd>{contactInfo.hours}</dd>
              </div>
              <div className="spec-row">
                <dt>نمایندگی</dt>
                <dd>{contactInfo.representation}</dd>
              </div>
              <div className="spec-row">
                <dt>چاپ‌ها</dt>
                <dd>
                  <Link href="/fa/nazari/prints/">فرم استعلام</Link>
                </dd>
              </div>
            </dl>
          </div>
          <div>
            <h2>یادداشت‌ها</h2>
            <p style={{ marginTop: 10, marginBottom: 20 }}>{contactInfo.newsletterLead}</p>
            <NewsletterForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
