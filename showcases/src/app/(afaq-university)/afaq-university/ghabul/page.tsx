import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { admissionDates, admissionSteps, ghabulNote, pageMetaMap } from "@/sites/afaq-university/content";
import { AdmissionsChecklist, SiteFooter, SiteNav } from "@/sites/afaq-university/components";

export const metadata: Metadata = pageMeta({
  site: "دانشگاه آفاق",
  ...pageMetaMap.ghabul,
  lang: "fa",
});

export default function GhabulPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>پذیرش کارشناسی ۱۴۰۴</h1>
          <p className="lead">
            پذیرش در دانشگاه آفاق پنج مرحلهٔ مشخص دارد؛ هیچ مرحله‌ای تغییر ناگهانی نمی‌گیرد و همهٔ
            تاریخ‌ها همین‌جا و در دفترچه اعلام می‌شود.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="sec-head">
            <div>
              <h2>مراحل پنج‌گانهٔ پذیرش</h2>
              <p>از خواندن دفترچه تا انتخاب واحد ترم اول.</p>
            </div>
          </div>
          <div>
            {admissionSteps.map((s, i) => (
              <Reveal key={s.num} delay={i * 40}>
                <div className="step">
                  <span className="step-num">{s.num}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <div>
              <h2>چک‌لیست داوطلب</h2>
              <p>
                هر مرحله را که انجام دادید تیک بزنید؛ وضعیت شما در همین مرورگر ذخیره می‌شود و دفعهٔ
                بعد ادامه می‌دهید.
              </p>
            </div>
          </div>
          <AdmissionsChecklist />
        </section>

        <section className="u-container">
          <div className="sec-head">
            <div>
              <h2>جدول تاریخ‌های پذیرش {admissionDates.year}</h2>
              <p>تاریخ‌ها نهایی است؛ تغییر احتمالی فقط با اطلاعیهٔ رسمی اعلام می‌شود.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="dates-table">
              <thead>
                <tr>
                  <th>رویداد</th>
                  <th>تاریخ</th>
                  <th>محل و توضیح</th>
                </tr>
              </thead>
              <tbody>
                {admissionDates.rows.map(([event, date, note]) => (
                  <tr key={event}>
                    <td>{event}</td>
                    <td>{date}</td>
                    <td>{note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="band">
          <div className="u-container band-grid">
            <div>
              <h2>{ghabulNote.title}</h2>
              <p style={{ color: "var(--muted)", marginTop: 12 }}>{ghabulNote.text}</p>
              <div className="hero-actions">
                <Link href="/afaq-university/contact/" className="btn btn-solid">
                  پرسش از دفتر پذیرش
                </Link>
                <Link href="/afaq-university/faculties/" className="btn btn-line">
                  مرور رشته‌ها
                </Link>
              </div>
            </div>
            <figure className="figure">
              <img
                src="/img/afaq/hero-campus.webp"
                alt="ساختمان مرکزی دانشگاه آفاق، محل دفتر پذیرش"
                width={1344}
                height={768}
                loading="lazy"
              />
              <figcaption>دفتر پذیرش، طبقهٔ دوم ساختمان مرکزی — مراجعهٔ حضوری شنبه تا پنجشنبه</figcaption>
            </figure>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
