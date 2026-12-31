import type { Metadata } from "next";
import Link from "next/link";
import { toFa } from "@/lib/fa";
import { pageMeta } from "@/lib/seo";
import {
  brand,
  courses,
  instructorById,
  pageMetaMap,
  priceText,
  statusLabel,
} from "@/sites/ravand-academy/content";
import { EnrollFlow, SiteFooter, SiteNav, SyllabusAccordion } from "@/sites/ravand-academy/components";

export const metadata: Metadata = pageMeta({
  site: "آکادمی رَوَند",
  ...pageMetaMap.dade,
  lang: "fa",
});

export default function DadeBazarganiPage() {
  const course = courses.find((c) => c.id === "dade-bazargani") ?? courses[0];
  const inst = instructorById(course.instructorId);
  const others = courses.filter((c) => c.path === course.path && c.id !== course.id);

  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container crumb">
          <Link href="/ravand-academy/courses/">دوره‌ها</Link>
          <span aria-hidden="true">/</span>
          <span>مسیر {course.pathLabel}</span>
          <span aria-hidden="true">/</span>
          <span>{course.title}</span>
        </div>

        <div className="u-container detail-head">
          <div>
            <div className="ccard-meta">
              <span className="tag">{course.pathLabel}</span>
              <span className="tag">{course.level}</span>
              <span className="tag tag-open">{statusLabel[course.status]}</span>
            </div>
            <h1 style={{ marginTop: 12 }}>{course.title}</h1>
            <p className="lead">{course.summary}</p>
          </div>
          <table className="meta-table">
            <tbody>
              <tr>
                <td>مسیر</td>
                <td>{course.pathLabel}</td>
              </tr>
              <tr>
                <td>سطح</td>
                <td>{course.level}</td>
              </tr>
              <tr>
                <td>شروع</td>
                <td>{course.start}</td>
              </tr>
              <tr>
                <td>طول دوره</td>
                <td>{course.weeksLabel}</td>
              </tr>
              <tr>
                <td>جلسهٔ زنده</td>
                <td>دوهفتگی، یک ساعت و نیم</td>
              </tr>
              <tr>
                <td>ظرفیت</td>
                <td>{toFa(brand.capacity)} نفر</td>
              </tr>
              <tr>
                <td>مدرس</td>
                <td>{inst?.name}</td>
              </tr>
              <tr>
                <td>وضعیت ثبت‌نام</td>
                <td>{statusLabel[course.status]}</td>
              </tr>
              <tr>
                <td>هزینه</td>
                <td>{priceText(course.price)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <figure className="u-container detail-figure">
          <img
            src={course.image?.src}
            alt={course.image?.alt}
            width={course.image?.w}
            height={course.image?.h}
            loading="lazy"
          />
          <figcaption>
            میز کار جلسهٔ مسیر داده؛ از هفتهٔ دوم، تکلیف‌های خودتان همین‌جا نقد می‌شود.
          </figcaption>
        </figure>

        <section className="sec">
          <div className="u-container detail-grid">
            <div>
              <h2 className="sec-title">سیلابس هفته‌به‌هفته</h2>
              <p className="syllabus-note">
                هر هفته با سه موضوع و یک تکلیف تمام می‌شود؛ تکلیف‌ها بازخورد فردی می‌گیرند و
                ضبط جلسهٔ زندهٔ هر دوره تا پایان دوره در دسترس است.
              </p>
              <SyllabusAccordion courseId={course.id} />
            </div>

            <aside className="detail-aside">
              <div className="inst-card">
                <p className="inst-role">{inst?.role}</p>
                <h3>{inst?.name}</h3>
                <p>{inst?.bio}</p>
                <p className="inst-teaches">
                  <b>در رَوَند تدریس می‌کند: </b>
                  {inst?.teaches.join("، ")}
                </p>
                <Link
                  href="/ravand-academy/ostadanha/"
                  className="sec-link"
                  style={{ display: "inline-block", marginTop: 10 }}
                >
                  همهٔ استادان
                </Link>
              </div>

              <EnrollFlow course={course} />
            </aside>
          </div>
        </section>

        <section className="sec">
          <div className="u-container">
            <div className="sec-head">
              <h2>دوره‌های دیگر مسیر {course.pathLabel}</h2>
              <Link href="/ravand-academy/courses/" className="sec-link">
                همهٔ دوره‌ها
              </Link>
            </div>
            <ul className="path-courses">
              {others.map((c) => (
                <li key={c.id}>
                  {c.href ? <Link href={c.href}>{c.title}</Link> : <span className="pc-closed">{c.title}</span>}
                  <span className="pc-meta">
                    {c.level} — شروع {c.start} — {statusLabel[c.status]}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
