import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { brand, contact, pageMetaMap } from "@/sites/ravand-academy/content";
import { AdvisorForm, SiteFooter, SiteNav } from "@/sites/ravand-academy/components";

export const metadata: Metadata = pageMeta({
  site: "آکادمی رَوَند",
  ...pageMetaMap.contact,
  lang: "fa",
});

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main>
        <header className="u-container page-head">
          <p className="kicker">بیست دقیقه تلفنی، رایگان</p>
          <h1>مشاورهٔ مسیر</h1>
          <p className="lead">{contact.lead}</p>
        </header>

        <section style={{ paddingBottom: "clamp(40px, 7vw, 84px)" }}>
          <div className="u-container contact-grid">
            <div>
              <dl className="contact-info">
                <dt>ایمیل</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  <a href={`mailto:${brand.email}`} style={{ textDecoration: "none" }}>
                    {brand.email}
                  </a>
                </dd>
                <dt>ساعات پاسخ‌گویی</dt>
                <dd>{brand.hours}</dd>
              </dl>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 22 }}>
                {contact.afterNote}
              </p>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 12 }}>
                برای پرسش‌های عمومی دربارهٔ دوره‌ها، اول صفحهٔ{" "}
                <Link href="/ravand-academy/faq/" style={{ color: "var(--ink)" }}>
                  پرسش‌های پرتکرار
                </Link>{" "}
                را ببینید؛ شاید جواب‌تان همان‌جا باشد.
              </p>
            </div>
            <AdvisorForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
