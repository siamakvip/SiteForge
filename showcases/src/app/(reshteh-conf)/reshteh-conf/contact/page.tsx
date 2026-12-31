import type { Metadata } from "next";
import Link from "next/link";
import { contact, pageMetaMap, sponsors, venue } from "@/sites/reshteh-conf/content";
import { SponsorForm, SiteFooter, SiteNav } from "@/sites/reshteh-conf/components";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 28px" }}>
          <span className="sec-label">دبیرخانه و حامی‌ها</span>
          <h1>تماس</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            برای پرسش بلیت و بورسیه، یا گرفتن ردیف حامی، همین‌جا شروع کنید؛ دبیرخانه در بازهٔ
            ساعات کاری پاسخ می‌دهد.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="contact-grid">
            <div>
              <h2 style={{ marginBottom: 6 }}>دبیرخانهٔ کنفرانس</h2>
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
                <dt>ساعات پاسخ‌گویی</dt>
                <dd>{contact.hours}</dd>
                <dt>مکان رویداد</dt>
                <dd>{venue.name}</dd>
              </dl>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 22 }}>
                برای درخواست بورسیهٔ دانشجویی، دو سه جملهٔ کوتاه دربارهٔ پروژهٔ خودتان بنویسید و
                همین ایمیل را استفاده کنید؛ بررسی با کمیتهٔ برنامه است.
              </p>
            </div>
            <div>
              <h2 style={{ marginBottom: 6 }}>درخواست حمایت</h2>
              <SponsorForm />
            </div>
          </div>
        </section>

        <section className="u-container" style={{ borderBottom: "none" }}>
          <div className="sec-head">
            <h2>ردیف‌های حامی</h2>
          </div>
          <div className="pack-list">
            {sponsors.packages.map((p) => (
              <div className="pack-row" key={p.name}>
                <span className="pack-name">{p.name}</span>
                <span className="pack-price">{p.price}</span>
                <span className="pack-note">{p.note}</span>
              </div>
            ))}
          </div>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 18 }}>
            حامیان نسخهٔ چهارم تا امروز: {sponsors.list.join("، ")}. فهرست نهایی حامیان دو هفته پیش
            از کنفرانس منتشر می‌شود.
          </p>
          <div style={{ marginTop: 24 }}>
            <Link href="/reshteh-conf/ticket/" className="btn btn-accent">
              خرید تیکت
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
