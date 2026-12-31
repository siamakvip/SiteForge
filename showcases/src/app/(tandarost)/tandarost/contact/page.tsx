import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { brand, contact } from "@/sites/tandarost/content";
import { ContactForm, SiteFooter, SiteNav } from "@/sites/tandarost/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: "تماس و پذیرش",
  description:
    "نشانی، تلفن پذیرش و ساعات کاری کلینیک تندرست در سعادت‌آباد؛ فرم پیام با کد پیگیری.",
  lang: "fa",
});

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main id="tnd-main">
        <section className="u-container" style={{ paddingBottom: 0 }}>
          <div className="sec-head">
            <span className="kicker">تماس</span>
            <h1>پذیرش و راه‌های ارتباط</h1>
            <p className="lead" style={{ marginTop: 12 }}>
              برای نوبت، از صفحهٔ «گرفتن نوبت» استفاده کنید که سریع‌تر است؛ برای بقیهٔ موضوع‌ها،
              تلفن یا فرم پیام در خدمتتان است.
            </p>
          </div>
        </section>

        <section className="u-container" style={{ paddingTop: 24 }}>
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
                <dt>نشانی</dt>
                <dd>{contact.address}</dd>
                <dt>تلفن پذیرش</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {contact.phone}
                </dd>
                <dt>ایمیل</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {contact.email}
                </dd>
                <dt>ساعات کاری</dt>
                <dd>{contact.hours}</dd>
                <dt>آزمایشگاه</dt>
                <dd>{contact.labHours}</dd>
                <dt>دسترسی</dt>
                <dd>{contact.parking}</dd>
              </dl>
              <p className="muted-note" style={{ marginTop: 20, maxWidth: "54ch" }}>
                برای مرور جواب آزمایش یا تغییر نوبت، تماس تلفنی از فرم سریع‌تر است. در ساعات غیر
                اداری، پیام بگذارید؛ تا یک روز کاری پاسخ می‌دهیم.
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
