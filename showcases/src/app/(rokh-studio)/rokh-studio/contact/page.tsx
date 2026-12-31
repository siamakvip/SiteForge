import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { contact } from "@/sites/rokh-studio/content";
import { ContactForm, SiteFooter, SiteNav } from "@/sites/rokh-studio/components";

export const metadata: Metadata = pageMeta({
  site: "استودیو رُخ",
  title: "تماس",
  description: "فرم پروژهٔ جدید و اطلاعات تماس استودیو رُخ در کریم‌خان تهران.",
  lang: "fa",
});

export default function RokhContactPage() {
  return (
    <>
      <SiteNav />
      <main id="rokh-main">
        <div className="u-container pagehead">
          <span className="idx">۰۵ — تماس</span>
          <h1>پروژهٔ جدید را با یک فهرست شروع می‌کنیم.</h1>
          <p className="lead">
            دربارهٔ کسب‌وکار، مخاطب و بازهٔ بودجه بنویسید؛ پاسخ کوتاه و دقیق می‌دهیم و بازهٔ قیمت
            پیش از جلسهٔ دوم اعلام می‌شود.
          </p>
        </div>

        <section className="u-container">
          <div className="contact-grid">
            <div>
              <dl className="cinfo">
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
              <p className="cnote">{contact.note}</p>
            </div>
            <ContactForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
