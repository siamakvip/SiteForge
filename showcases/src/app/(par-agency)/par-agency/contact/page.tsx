import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap, contact } from "@/sites/par-agency/content";
import { SiteFooter, SiteNav } from "@/sites/par-agency/components";

export const metadata: Metadata = pageMetaMap.contact;

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>تماس</h1>
          <p className="lead">{contact.lead}</p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="contact-grid">
            <dl className="contact-info">
              <dt>نشانی</dt>
              <dd>{contact.address}</dd>
              <dt>تلفن</dt>
              <dd dir="ltr" style={{ textAlign: "start" }}>
                <a href={`tel:${contact.phoneTel}`}>{contact.phone}</a>
              </dd>
              <dt>ایمیل</dt>
              <dd dir="ltr" style={{ textAlign: "start" }}>
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
              </dd>
              <dt>ساعات کاری</dt>
              <dd>{contact.hours}</dd>
              <dt>برای مرسولات چاپی</dt>
              <dd>{contact.shipping}</dd>
            </dl>
            <div className="contact-side">
              <h2 className="aside-title">قبل از تماس</h2>
              <p>{contact.before}</p>
              <Link href="/par-agency/brief/" className="btn btn-solid">
                رفتن به فرم برویف
              </Link>
              <p className="fine-note">{contact.media}</p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
