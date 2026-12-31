import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { toFa } from "@/lib/fa";
import { pageMeta } from "@/lib/seo";
import { faculties, pageMetaMap, type Faculty } from "@/sites/afaq-university/content";
import { SiteFooter, SiteNav } from "@/sites/afaq-university/components";

export const metadata: Metadata = pageMeta({
  site: "دانشگاه آفاق",
  ...pageMetaMap.faculties,
  lang: "fa",
});

export default function FacultiesPage() {
  const totalFields = faculties.reduce((sum, f) => sum + f.fields.length, 0);
  const entryOf = (f: Faculty) =>
    f.specs.find(([k]) => k === "ورودی" || k === "آزمون ورودی");

  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>دانشکده‌ها</h1>
          <p className="lead">
            دانشگاه آفاق {toFa(faculties.length)} دانشکده و {toFa(totalFields)} رشتهٔ کارشناسی دارد؛
            هر دانشکده در ساختمان خودش، با آزمایشگاه یا استودیوی مخصوص و گروه‌های درس کوچک.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="fgrid fgrid-2">
            {faculties.map((f, i) => (
              <Reveal key={f.id} delay={i * 50}>
                <article className="fcard">
                  <img
                    src={f.image.src}
                    alt={f.image.alt}
                    width={f.image.width}
                    height={f.image.height}
                    loading="lazy"
                  />
                  <div className="fcard-body">
                    <span className="fnum">{f.num}</span>
                    <h3>{f.name}</h3>
                    <p className="fcard-sub">{f.desc}</p>
                    <p className="fcard-fields">{f.sub}</p>
                    {f.href ? (
                      <Link href={f.href} className="fcard-link">
                        صفحهٔ دانشکده و رشته‌ها
                      </Link>
                    ) : (
                      <span
                        className="fcard-link"
                        style={{ textDecoration: "none", color: "var(--muted)" }}
                      >
                        {toFa(f.fields.length)} رشته — در دفترچهٔ پذیرش ۱۴۰۴
                      </span>
                    )}
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <div>
              <h2>ایندکس دانشکده‌ها و رشته‌ها</h2>
              <p>جدول یک‌نگاهی برای مقایسهٔ رشته‌ها پیش از انتخاب.</p>
            </div>
            <Link href="/afaq-university/ghabul/" className="sec-link">
              ضوابط و تاریخ‌های پذیرش
            </Link>
          </div>
          <div className="table-wrap">
            <table className="dates-table">
              <thead>
                <tr>
                  <th>دانشکده</th>
                  <th>رشته‌ها</th>
                  <th>ورودی</th>
                  <th>فضای کار اختصاصی</th>
                </tr>
              </thead>
              <tbody>
                {faculties.map((f) => (
                  <tr key={f.id}>
                    <td>
                      {f.href ? <Link href={f.href}>{f.name}</Link> : f.name}
                    </td>
                    <td>{f.fields.map((p) => p.name).join("، ")}</td>
                    <td>
                      {entryOf(f)?.[1] ?? "بررسی سوابق تحصیلی"}
                    </td>
                    <td>{f.labs.map((l) => l.name).join("، ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 16 }}>
            ظرفیت پذیرش هر رشته در دفترچهٔ پذیرش ۱۴۰۴ آمده است؛ برای سؤال ریزتر با دفتر پذیرش
            تماس بگیرید.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
