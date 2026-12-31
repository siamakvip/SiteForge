import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { contact } from "@/sites/zarrineh/content";
import { ContactInquiry, SiteFooter, SiteNav } from "@/sites/zarrineh/components";

export const metadata: Metadata = pageMeta({
  site: "زرینه",
  title: "تماس و استعلام قیمت روز",
  description: "نشانی، تلفن و فرم استعلام قیمت روز کارگاه جواهرات زرینه در بازار طلای تهران.",
  lang: "fa",
  ogImage: "/img/zarrineh/workshop.webp",
});

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <h1>تماس و استعلام قیمت روز</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            {contact.note}
          </p>
        </div>
        <section style={{ borderTop: "none" }}>
          <div className="u-container two-col">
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
                برای ارزیابی قطعهٔ قدیمی یا گرفتن وقت جلسهٔ اسکیس، پیش از آمدن تماس بگیرید؛ میز کار
                ظرفیت مشخصی دارد و بدون وقت ممکن است منتظر بمانید.
              </p>
            </div>
            <ContactInquiry />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
