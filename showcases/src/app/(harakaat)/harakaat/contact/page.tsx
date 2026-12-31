import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { contactInfo } from "@/sites/harakaat/content";
import { SiteFooter, SiteNav, TrialForm } from "@/sites/harakaat/components";

export const metadata: Metadata = pageMeta({
  site: "استودیو حرکت",
  title: "جلسهٔ آزمایشی",
  description:
    "ثبت جلسهٔ آزمایشی استودیو حرکت؛ ۴۵ دقیقه رایگان در یکی از کلاس‌ها، با کد پیگیری و هماهنگی تلفنی.",
  lang: "fa",
});

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container no-line">
          <h1>جلسهٔ آزمایشی</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            یک بار، ۴۵ دقیقه، رایگان. فرم را پر کنید؛ برای هماهنگی نهایی ساعت، تا یک روز کاری
            تماس می‌گیریم.
          </p>
        </section>

        <section className="u-container no-line">
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
                <dt>نشانی</dt>
                <dd>{contactInfo.address}</dd>
                <dt>تلفن</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {contactInfo.phone}
                </dd>
                <dt>ایمیل</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {contactInfo.email}
                </dd>
                <dt>ساعات کاری</dt>
                <dd>{contactInfo.hours}</dd>
              </dl>
              <figure className="fig" style={{ marginTop: 28 }}>
                <img
                  src={contactInfo.image.src}
                  alt={contactInfo.image.alt}
                  loading="lazy"
                  width={900}
                  height={675}
                />
                <figcaption>{contactInfo.image.caption}</figcaption>
              </figure>
            </div>
            <TrialForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
