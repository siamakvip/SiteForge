import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { branches, contact, pageMetaMap } from "@/sites/mehr-namak/content";
import { ContactForm, SiteFooter, SiteNav } from "@/sites/mehr-namak/components";

export const metadata: Metadata = pageMeta({
  site: "مِهر و نمک",
  ...pageMetaMap.contact,
  lang: "fa",
});

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(36px, 6vw, 72px) 0 24px" }}>
          <h1>تماس و پیام</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            برای رزرو جمعی، مناسبت خانوادگی یا همان حرف‌های معمولی؛ پاسخ کوتاه اما دقیق می‌دهیم.
          </p>
        </div>
        <section className="u-container" style={{ borderTop: "none", paddingBottom: "clamp(48px, 8vw, 96px)" }}>
          <div className="contact-grid">
            <div>
              <dl className="contact-info">
                {branches.map((b) => (
                  <div key={b.id}>
                    <dt>{b.name} — نشانی</dt>
                    <dd>{b.address}</dd>
                    <dt>تلفن</dt>
                    <dd dir="ltr" style={{ textAlign: "start" }}>
                      <a href={`tel:${b.phoneTel}`}>{b.phoneDisplay}</a>
                    </dd>
                    <dt>ساعات کاری</dt>
                    <dd>{b.hours.map((r) => `${r.label} ${r.span}`).join("؛ ")}</dd>
                  </div>
                ))}
                <dt>ایمیل</dt>
                <dd dir="ltr" style={{ textAlign: "start" }}>
                  <a href={`mailto:${contact.email}`}>{contact.email}</a>
                </dd>
              </dl>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 22 }}>{contact.note}</p>
            </div>
            <ContactForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
