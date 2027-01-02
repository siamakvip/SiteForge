import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import {
  brand,
  courses,
  instructorById,
  pageMetaMap,
  priceText,
  statusLabel,
} from "@/sites/ravand-academy/content.en";
import { EnrollFlow, SiteFooter, SiteNav, SyllabusAccordion } from "@/sites/ravand-academy/components.en";

export const metadata: Metadata = pageMeta({
  site: "Ravand Academy",
  ...pageMetaMap.mahsul,
  lang: "en",
});

export default function MahsulMetrikPage() {
  const course = courses.find((c) => c.id === "mahsul-metrik") ?? courses[1];
  const inst = instructorById(course.instructorId);
  const others = courses.filter((c) => c.path === course.path && c.id !== course.id);

  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container crumb">
          <Link href="/en/ravand-academy/courses/">Courses</Link>
          <span aria-hidden="true">/</span>
          <span>{course.pathLabel} track</span>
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
                <td>Track</td>
                <td>{course.pathLabel}</td>
              </tr>
              <tr>
                <td>Level</td>
                <td>{course.level}</td>
              </tr>
              <tr>
                <td>Starts</td>
                <td>{course.start}</td>
              </tr>
              <tr>
                <td>Length</td>
                <td>{course.weeksLabel}</td>
              </tr>
              <tr>
                <td>Live session</td>
                <td>Biweekly, ninety minutes</td>
              </tr>
              <tr>
                <td>Capacity</td>
                <td>{brand.capacity} seats</td>
              </tr>
              <tr>
                <td>Instructor</td>
                <td>{inst?.name}</td>
              </tr>
              <tr>
                <td>Enrollment status</td>
                <td>{statusLabel[course.status]}</td>
              </tr>
              <tr>
                <td>Fee</td>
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
            The roadmap critique session; your own quarter-long roadmap is this course's final assignment.
          </figcaption>
        </figure>

        <section className="sec">
          <div className="u-container detail-grid">
            <div>
              <h2 className="sec-title">The week-by-week syllabus</h2>
              <p className="syllabus-note">
                Every week ends with three topics and one assignment; assignments get individual
                feedback, and each course's live-session recording stays available until the course ends.
              </p>
              <SyllabusAccordion courseId={course.id} />
            </div>

            <aside className="detail-aside">
              <div className="inst-card">
                <p className="inst-role">{inst?.role}</p>
                <h3>{inst?.name}</h3>
                <p>{inst?.bio}</p>
                <p className="inst-teaches">
                  <b>Teaches at Ravand: </b>
                  {inst?.teaches.join(", ")}
                </p>
                <Link
                  href="/en/ravand-academy/ostadanha/"
                  className="sec-link"
                  style={{ display: "inline-block", marginTop: 10 }}
                >
                  All instructors
                </Link>
              </div>

              <EnrollFlow course={course} />
            </aside>
          </div>
        </section>

        <section className="sec">
          <div className="u-container">
            <div className="sec-head">
              <h2>More courses on the {course.pathLabel} track</h2>
              <Link href="/en/ravand-academy/courses/" className="sec-link">
                All courses
              </Link>
            </div>
            <ul className="path-courses">
              {others.map((c) => (
                <li key={c.id}>
                  {c.href ? <Link href={c.href}>{c.title}</Link> : <span className="pc-closed">{c.title}</span>}
                  <span className="pc-meta">
                    {c.level} — starts {c.start} — {statusLabel[c.status]}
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
