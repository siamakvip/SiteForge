import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap, scholarship, tiers, tomanEn } from "@/sites/reshteh-conf/content.en";
import { FaqAccordion, SiteFooter, SiteNav, TicketPurchase } from "@/sites/reshteh-conf/components.en";

export const metadata: Metadata = pageMetaMap.ticket;

export default function TicketPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 28px" }}>
          <span className="sec-label">Three ticket tiers — transparent pricing, no service fees</span>
          <h1>Tickets</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Every ticket covers all three days; what differs is workshop access, session recordings
            and team services.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="tiers">
            {tiers.map((t, i) => (
              <div className="tier-row" key={t.id}>
                <div>
                  <span className="tier-name">{t.name}</span>
                  <span className="tier-price">
                    {tomanEn(t.price)}
                    <span className="tier-unit">{` / per ${t.unit}`}</span>
                  </span>
                  <span className="tier-note">{t.note}</span>
                </div>
                <ul className="tier-perks">
                  {t.perks.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <div className="tier-sel">
                  <a href="#buy" className={i === 1 ? "btn btn-accent btn-mini" : "btn btn-line btn-mini"}>
                    Choose this tier
                  </a>
                </div>
              </div>
            ))}
          </div>

          <div id="buy">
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
                  Capacity: <b style={{ color: "var(--ink)" }}>80 tickets</b>; every applicant is
                  notified by email.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="u-container" style={{ borderBottom: "none" }}>
          <div className="sec-head">
            <h2>Quick answers</h2>
          </div>
          <FaqAccordion />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
