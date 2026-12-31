import type { Metadata } from "next";
import { contact, pageMetaMap } from "@/sites/arian-motors/content";
import { DriveBooking, SiteFooter, SiteNav } from "@/sites/arian-motors/components";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 28px" }}>
          <p className="eyebrow">تماس و رزرو تست‌درایو</p>
          <h1>تست‌درایو جادهٔ مخصوص</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            وقت تست‌درایو را همین‌جا رزرو کنید؛ کد پیگیری می‌گیرید و هماهنگی نهایی با تماس تلفنی
            تأیید می‌شود. بازدید حضوری بدون وقت قبلی هم باز است.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none", paddingBottom: 96 }}>
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
                <dt>نشانی</dt>
                <dd>{contact.address}</dd>
                <dt>تلفن دفتر</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>{contact.phone}</dd>
                <dt>موبایل هماهنگی تست‌درایو</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>{contact.mobile}</dd>
                <dt>ایمیل</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  <a href="mailto:sales@arian-motors.ir" style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>
                    {contact.email}
                  </a>
                </dd>
                <dt>ساعات کاری</dt>
                <dd>{contact.hours}</dd>
              </dl>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 22 }}>
                تست‌درایو با گواهینامهٔ معتبر و همراه کارشناس گالری انجام می‌شود؛ مسیر پیشنهادی،
                جادهٔ مخصوص تا پل کرج است.
              </p>
            </div>
            <DriveBooking />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
