import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import {
  ConsultForm,
  RiskNote,
  SessionList,
  SiteFooter,
  SiteNav,
} from "@/sites/sarmaye-negar/components";
import { brand, contact, pageMetaMap } from "@/sites/sarmaye-negar/content";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: pageMetaMap.contact.title,
  description: pageMetaMap.contact.description,
  lang: "fa",
});

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 26px" }}>
          <h1>تماس و درخواست جلسه</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            جلسهٔ اول یک ساعت، بدون هزینه و بدون تعهد است. فرم را پر کنید؛ کد پیگیری بیدرنگ
            می‌گیرید و تا دو روز کاری برای هماهنگی تماس می‌گیریم.
          </p>
        </div>

        <section className="no-line u-container">
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
                <dt>نشانی دفتر</dt>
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
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 22, maxWidth: "44ch" }}>
                {contact.freeNote}
              </p>
              <div style={{ marginTop: 24 }}>
                <RiskNote />
              </div>
            </div>
            <div>
              <ConsultForm />
            </div>
          </div>
          <SessionList />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
