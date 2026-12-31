import type { Metadata } from "next";
import Link from "next/link";
import { toFa } from "@/lib/fa";
import { days, halls, pageMetaMap, sessions } from "@/sites/reshteh-conf/content";
import { ScheduleBoard, SiteFooter, SiteNav } from "@/sites/reshteh-conf/components";

export const metadata: Metadata = pageMetaMap.schedule;

export default function SchedulePage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 8px" }}>
          <span className="sec-label">{`برنامهٔ ${toFa(3)} روزه — ${toFa(sessions.length)} جلسه در ${toFa(3)} سالن`}</span>
          <h1>تقویم جلسات</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            سه روز موازی در سه سالن؛ ساعت‌ها به وقت تهران نوشته شده‌اند. برای جزئیات هر جلسه —
            خلاصه، سالن، سطح و سخنران — همان ردیف را باز کنید.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none", paddingTop: 28 }}>
          <ScheduleBoard />
        </section>

        <section className="u-container sec-tight" style={{ borderTop: "none" }}>
          <div className="sec-head">
            <h2>سالن‌های میزبان</h2>
            <Link href="/reshteh-conf/mahal/" className="sec-link">
              نقشه و دسترسی
            </Link>
          </div>
          <table className="hall-table">
            <tbody>
              {halls.map((h) => (
                <tr key={h.id}>
                  <td>
                    <strong style={{ fontWeight: 600 }}>{h.name}</strong>
                    <span style={{ display: "block", color: "var(--muted)", fontSize: 13 }}>{h.cap}</span>
                  </td>
                  <td>{h.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="cta-band" style={{ borderBottom: "none" }}>
          <div className="u-container">
            <h2>برنامه را با بلیت مناسب دنبال کنید</h2>
            <p className="lead">
              جلسات سالن رَشته ضبط می‌شود؛ کارگاه‌های سالن بافت فقط حضوری‌اند و ظرفیت‌شان محدود است.
            </p>
            <div className="hero-cta">
              <Link href="/reshteh-conf/ticket/" className="btn btn-accent">
                خرید تیکت
              </Link>
            </div>
            <p style={{ marginTop: 14, color: "var(--muted)", fontSize: 13.5 }}>
              {days.map((d) => `${d.label}: ${d.date}`).join(" · ")}
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
