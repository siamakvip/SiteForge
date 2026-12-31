import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { meta, contact } from "@/sites/sabalan-industry/content";
import { QuoteForm, SiteFooter, SiteNav } from "@/sites/sabalan-industry/components";

export const metadata: Metadata = pageMeta({
  site: "صنعت‌گستر سبلان",
  title: meta.contact.title,
  description: meta.contact.description,
  lang: "fa",
});

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container" style={{ padding: "clamp(40px,7vw,72px) 0 8px" }}>
          <h1>استعلام فنی</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            محصول، ظرفیت هدف و متراژ سالن را بنویسید؛ با کد پیگیری جواب می‌دهیم و در صورت نیاز نقشهٔ
            اولیهٔ خط ضمیمه می‌شود.
          </p>
        </div>

        <section className="u-container sec" style={{ borderTop: "none" }}>
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
                <dt>نشانی کارخانه</dt>
                <dd>{contact.address}</dd>
                <dt>تلفن</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  {contact.phone}
                </dd>
                <dt>ایمیل</dt>
                <dd dir="ltr" style={{ textAlign: "start" }} className="mono">
                  {contact.email}
                </dd>
                <dt>ساعات کاری</dt>
                <dd>{contact.hours}</dd>
              </dl>
              <div className="tour">{contact.tour}</div>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 18 }}>
                برای استعلام قطعات یدکی، کد قطعهٔ حک‌شده روی دستگاه را ذکر کنید؛ پاسخ همان روز داده می‌شود.
              </p>
            </div>
            <QuoteForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
