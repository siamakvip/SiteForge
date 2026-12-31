import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap, scholarship, tiers } from "@/sites/reshteh-conf/content";
import { toFa } from "@/lib/fa";
import { FaqAccordion, SiteFooter, SiteNav, TicketPurchase } from "@/sites/reshteh-conf/components";

export const metadata: Metadata = pageMetaMap.ticket;

export default function TicketPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 28px" }}>
          <span className="sec-label">سه ردیف بلیت — قیمت شفاف، بدون سرویس اضافه</span>
          <h1>تیکت</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            همهٔ بلیت‌ها سه روز کامل را پوشش می‌دهند؛ تفاوت در دسترسی کارگاه‌ها، ضبط جلسات و
            خدمات سازمانی است.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="tiers">
            {tiers.map((t, i) => (
              <div className="tier-row" key={t.id}>
                <div>
                  <span className="tier-name">{t.name}</span>
                  <span className="tier-price">
                    {`${toFa(t.price.toLocaleString("en-US").replace(/,/g, "٬"))} تومان`}
                    <span className="tier-unit">{` / هر ${t.unit}`}</span>
                  </span>
                  <span className="tier-note">{t.note}</span>
                </div>
                <ul className="tier-perks">
                  {t.perks.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <div className="tier-sel">
                  <a href="#kharid" className={i === 1 ? "btn btn-accent btn-mini" : "btn btn-line btn-mini"}>
                    انتخاب این ردیف
                  </a>
                </div>
              </div>
            ))}
          </div>

          <div id="kharid">
            <TicketPurchase />
          </div>
        </section>

        <section className="scholar" style={{ borderBottom: "none" }}>
          <div className="u-container">
            <div className="scholar-grid">
              <div>
                <h2>{scholarship.title}</h2>
                <p className="lead" style={{ marginTop: 12 }}>
                  {scholarship.text}
                </p>
                <div style={{ marginTop: 20 }}>
                  <Link href={scholarship.cta.href} className="btn btn-line">
                    {scholarship.cta.label}
                  </Link>
                </div>
              </div>
              <div className="scholar-meta">
                <p>{scholarship.deadline}</p>
                <p>{scholarship.announce}</p>
                <p>
                  ظرفیت: <b style={{ color: "var(--ink)" }}>۸۰ بلیت</b>؛ نتیجهٔ هر درخواست با ایمیل
                  اعلام می‌شود.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="u-container" style={{ borderBottom: "none" }}>
          <div className="sec-head">
            <h2>پرسش‌های کوتاه</h2>
          </div>
          <FaqAccordion />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
