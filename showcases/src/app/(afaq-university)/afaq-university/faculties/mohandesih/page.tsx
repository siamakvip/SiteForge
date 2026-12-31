import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { toFa } from "@/lib/fa";
import { pageMeta } from "@/lib/seo";
import { faculties, pageMetaMap } from "@/sites/afaq-university/content";
import { FieldsAccordion, SiteFooter, SiteNav } from "@/sites/afaq-university/components";

export const metadata: Metadata = pageMeta({
  site: "دانشگاه آفاق",
  ...pageMetaMap.mohandesih,
  lang: "fa",
});

export default function MohandesihPage() {
  const faculty = faculties.find((f) => f.id === "mohandesih");
  if (!faculty) return null;

  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container">
          <nav className="crumbs" aria-label="مسیر صفحه">
            <Link href="/afaq-university/">خانه</Link>
            <span aria-hidden="true">/</span>
            <Link href="/afaq-university/faculties/">دانشکده‌ها</Link>
            <span aria-hidden="true">/</span>
            <span>مهندسی</span>
          </nav>
          <div className="page-head fac-head">
            <span className="fnum">{faculty.num}</span>
            <div>
              <h1>{faculty.name}</h1>
              <p className="lead">{faculty.desc}</p>
            </div>
          </div>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="split">
            <figure className="figure">
              <img
                src={faculty.image.src}
                alt={faculty.image.alt}
                width={faculty.image.width}
                height={faculty.image.height}
              />
              <figcaption>آزمایشگاه میکروکنترلر — هر گروه درس ۲۵ نفره در این ایستگاه‌ها کار می‌کند.</figcaption>
            </figure>
            <div>
              <h2>مشخصات دانشکده</h2>
              <table className="spec-table" style={{ marginTop: 14 }}>
                <tbody>
                  {faculty.specs.map(([k, v]) => (
                    <tr key={k}>
                      <td>{k}</td>
                      <td>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 12 }}>
                {toFa(faculty.fields.length)} رشتهٔ کارشناسی فعال؛ ظرفیت پذیرش ۱۴۰۴ مجموعاً ۱۸۰ نفر.
              </p>
            </div>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <div>
              <h2>رشته‌های کارشناسی</h2>
              <p>برای دیدن شرح هر رشته، روی آن بزنید.</p>
            </div>
          </div>
          <FieldsAccordion fields={faculty.fields} />
        </section>

        <section className="u-container">
          <div className="sec-head">
            <div>
              <h2>آزمایشگاه‌ها و کارگاه‌ها</h2>
              <p>فضای کار اختصاصی دانشکدهٔ مهندسی؛ ساعت آزاد برای دانشجویان با کارت پردیس.</p>
            </div>
          </div>
          <ul className="lab-list">
            {faculty.labs.map((l) => (
              <li key={l.name}>
                <b>{l.name}</b>
                <span>{l.desc}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="u-container">
          <Reveal>
            <p style={{ marginBottom: 18 }}>
              پذیرش این دانشکده با آزمون جامع ۲۸ خرداد انجام می‌شود؛ مراحل و چک‌لیست کامل در صفحهٔ
              پذیرش آمده است.
            </p>
            <div className="hero-actions" style={{ marginTop: 0 }}>
              <Link href="/afaq-university/ghabul/" className="btn btn-solid">
                راهنمای پذیرش ۱۴۰۴
              </Link>
              <Link href="/afaq-university/contact/" className="btn btn-line">
                پرسش از دفتر پذیرش
              </Link>
            </div>
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
