"use client";

/* Site-specific components for Ravand Academy (client island) — English tree.
 * All interactive sections: navigation, course filters, syllabus accordion,
 * demo enrollment flow, FAQ search and the track advising form. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import {
  Accordion,
  DemoFooter,
  Field,
  Reveal,
  cn,
  isEmail,
} from "@/lib/ui";
import { makeCode, useDemoList, type DemoEntry } from "@/lib/demo";
import {
  brand,
  contact as contactData,
  courses,
  faqs,
  hero as heroData,
  nav,
  statusLabel,
  syllabi,
  tomanEn,
  type Course,
} from "./content.en";

/* ---------- helpers ---------- */

function normPath(p: string): string {
  return p.replace(/\/+$/, "") || "/";
}

function enDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-GB");
  } catch {
    return "";
  }
}

/* ---------- top bar ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const path = normPath(usePathname() ?? "/");

  const isActive = (href: string) => {
    const h = normPath(href);
    return path === h || (h !== "/en/ravand-academy" && path.startsWith(h + "/"));
  };

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/en/ravand-academy/" className="brand" aria-label="Ravand Academy — home">
          <span className="brand-mark" aria-hidden="true" />
          Ravand
          <small>Three-Track Academy</small>
        </Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
        <nav className={cn("nav-links", open && "open")} aria-label="Main menu">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href) ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {n.label}
            </Link>
          ))}
          <Link href="/en/ravand-academy/contact/" className="nav-cta" onClick={() => setOpen(false)}>
            Track advising
          </Link>
        </nav>
      </div>
    </header>
  );
}

/* ---------- footer ---------- */

export function SiteFooter() {
  return (
    <footer>
      <div className="u-container foot-grid">
        <div>
          <p className="foot-title">{brand.name}</p>
          <p className="foot-muted">{brand.intro}</p>
          <div style={{ marginTop: 16 }}>
            <DemoFooter siteName={brand.name} lang="en" />
          </div>
        </div>
        <div>
          <p className="foot-title">Pages</p>
          {nav.map((n) => (
            <Link key={n.href} href={n.href}>
              {n.label}
            </Link>
          ))}
          <Link href="/en/ravand-academy/contact/">Track advising</Link>
        </div>
        <div>
          <p className="foot-title">Talk to us</p>
          <a href={`mailto:${brand.email}`} dir="ltr" style={{ textAlign: "start" }}>
            {brand.email}
          </a>
          <p className="foot-muted" style={{ marginTop: 6, fontSize: 12.5 }}>
            {brand.hours} — email replies usually arrive within one business day.
          </p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- week strip ---------- */

export function WeekStrip({ n }: { n: number }) {
  return (
    <ol className="week-strip" aria-label={`Week strip: ${n} weeks, each with a reviewed assignment`}>
      {Array.from({ length: n }, (_, i) => (
        <li key={i}>
          <b>{i + 1}</b>
          <span>Week</span>
        </li>
      ))}
    </ol>
  );
}

/* ---------- tall course card ---------- */

export function CourseCard({ course }: { course: Course }) {
  return (
    <article className="ccard">
      {course.image ? (
        <img
          className="ccard-thumb"
          src={course.image.src}
          alt={course.image.alt}
          loading="lazy"
          width={course.image.w}
          height={course.image.h}
        />
      ) : null}
      <div className="ccard-body">
        <div className="ccard-meta">
          <span className="tag">{course.pathLabel}</span>
          <span className="tag">{course.level}</span>
          <span className={cn("tag", course.status === "open" ? "tag-open" : "tag-full")}>
            {statusLabel[course.status]}
          </span>
        </div>
        <h3 className="ccard-title">
          {course.href ? (
            <Link href={course.href}>{course.title}</Link>
          ) : (
            course.title
          )}
        </h3>
        <p className="ccard-sum">{course.summary}</p>
        <WeekStrip n={course.weeks} />
        <dl className="ccard-foot">
          <div>
            <dt>Starts</dt>
            <dd>{course.start}</dd>
          </div>
          <div>
            <dt>Fee</dt>
            <dd>{tomanEn(course.price)}</dd>
          </div>
          <div>
            <dt>Length</dt>
            <dd>{course.weeksLabel}</dd>
          </div>
        </dl>
        {course.href ? (
          <Link href={course.href} className="ccard-link">
            Full syllabus and enrollment
          </Link>
        ) : (
          <Link href="/en/ravand-academy/contact/" className="ccard-link">
            Ask about this course
          </Link>
        )}
      </div>
    </article>
  );
}

/* ---------- course filters ---------- */

const PATH_OPTIONS = ["All", "Data", "Product", "Writing for the Web"] as const;
const LEVEL_OPTIONS = ["All", "Beginner", "Intermediate", "Advanced"] as const;
const STATUS_OPTIONS = ["All", "open", "full"] as const;

type PathOpt = (typeof PATH_OPTIONS)[number];
type LevelOpt = (typeof LEVEL_OPTIONS)[number];
type StatusOpt = (typeof STATUS_OPTIONS)[number];

const STATUS_TEXT: Record<StatusOpt, string> = {
  All: "All",
  open: "Enrollment open",
  full: "Class full",
};

function ChipGroup({
  label,
  options,
  value,
  onChange,
  textOf,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  textOf: (v: string) => string;
}) {
  return (
    <div className="chip-group" role="group" aria-label={`Filter: ${label}`}>
      <span className="chip-group-label">{label}</span>
      <div className="chips">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            className="chip"
            aria-pressed={value === o}
            onClick={() => onChange(o)}
          >
            {textOf(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function CoursesFilter() {
  const [path, setPath] = useState<PathOpt>("All");
  const [level, setLevel] = useState<LevelOpt>("All");
  const [status, setStatus] = useState<StatusOpt>("All");

  const list = courses.filter(
    (c) =>
      (path === "All" || c.pathLabel === path) &&
      (level === "All" || c.level === level) &&
      (status === "All" || c.status === status),
  );

  const reset = () => {
    setPath("All");
    setLevel("All");
    setStatus("All");
  };

  return (
    <div>
      <div className="filters">
        <ChipGroup
          label="Track"
          options={PATH_OPTIONS}
          value={path}
          onChange={(v) => setPath(v as PathOpt)}
          textOf={(v) => v}
        />
        <ChipGroup
          label="Level"
          options={LEVEL_OPTIONS}
          value={level}
          onChange={(v) => setLevel(v as LevelOpt)}
          textOf={(v) => v}
        />
        <ChipGroup
          label="Enrollment status"
          options={STATUS_OPTIONS}
          value={status}
          onChange={(v) => setStatus(v as StatusOpt)}
          textOf={(v) => STATUS_TEXT[v as StatusOpt]}
        />
        <p className="count-line" aria-live="polite">
          {list.length === courses.length ? (
            <>
              All {courses.length} courses
            </>
          ) : list.length === 0 ? (
            "No courses to show"
          ) : (
            <>
              {list.length} of {courses.length} courses
            </>
          )}
        </p>
      </div>

      <div aria-live="polite">
        {list.length === 0 ? (
          <div className="empty">
            <p>No course matches this filter combination.</p>
            <p>
              For example, Data &amp; Commerce is both a beginner course and open for enrollment; try
              loosening the filters.
            </p>
            <button type="button" className="btn btn-line" onClick={reset}>
              Clear filters
            </button>
          </div>
        ) : (
          <div className="course-grid">
            {list.map((c, i) => (
              <Reveal key={c.id} delay={i * 40}>
                <CourseCard course={c} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- home: hero with the open course card ---------- */

export function HomeHero({ course }: { course: Course }) {
  return (
    <div className="u-container hero">
      <div className="hero-copy">
        <p className="kicker">{heroData.kicker}</p>
        <h1>
          We grow practitioners,
          <br />
          not certificates.
        </h1>
        <p className="lead">{heroData.lead}</p>
        <ul className="hero-meta">
          {heroData.meta.map((m) => (
            <li key={m.b}>
              <b>{m.b}</b>
              {m.t}
            </li>
          ))}
        </ul>
        <div className="hero-actions">
          <Link href="/en/ravand-academy/courses/" className="btn btn-solid">
            Browse the courses
          </Link>
          <Link href="/en/ravand-academy/contact/" className="btn btn-line">
            Track advising
          </Link>
        </div>
      </div>

      <aside className="opencard" aria-label="Course open for enrollment">
        <p className="opencard-label">Now enrolling</p>
        <h2>
          <Link href={course.href ?? "/en/ravand-academy/courses/"}>{course.title}</Link>
        </h2>
        <div className="ccard-meta">
          <span className="tag">{course.pathLabel}</span>
          <span className="tag">{course.level}</span>
          <span className="tag tag-open">{statusLabel[course.status]}</span>
        </div>
        <p className="ccard-sum">{course.summary}</p>
        <WeekStrip n={course.weeks} />
        <dl className="opencard-info">
          <div>
            <dt>Starts</dt>
            <dd>{course.start}</dd>
          </div>
          <div>
            <dt>Fee</dt>
            <dd>{tomanEn(course.price)}</dd>
          </div>
          <div>
            <dt>Capacity</dt>
            <dd>{brand.capacity} seats</dd>
          </div>
        </dl>
        <Link href={course.href ?? "/en/ravand-academy/courses/"} className="btn btn-solid">
          The week-by-week syllabus
        </Link>
      </aside>
    </div>
  );
}

/* ---------- syllabus accordion ---------- */

export function SyllabusAccordion({ courseId }: { courseId: string }) {
  const weeks = syllabi[courseId] ?? [];
  return (
    <Accordion
      defaultOpen="w1"
      itemClass="acc-item"
      titleClass="acc-btn acc-syllabus"
      panelClass="acc-panel"
      items={weeks.map((w, i) => ({
        id: `w${i + 1}`,
        title: (
          <span className="syllabus-head">
            <span className="wk-chip">Week {i + 1}</span>
            <span className="syllabus-title">{w.title}</span>
            <span className="syllabus-deliv">Reviewed assignment</span>
          </span>
        ),
        content: (
          <div className="syllabus-body">
            <p className="syllabus-topics-label">This week's topics</p>
            <ul>
              {w.topics.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <p className="syllabus-deliv-full">
              <b>This week's assignment: </b>
              {w.deliverable}
            </p>
          </div>
        ),
      }))}
    />
  );
}

/* ---------- demo enrollment flow ---------- */

type EnrollEntry = DemoEntry & {
  courseId: string;
  courseTitle: string;
  name: string;
};

export function EnrollFlow({ course }: { course: Course }) {
  const [step, setStep] = useState<"form" | "summary" | "done">("form");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [lastCode, setLastCode] = useState<string | null>(null);
  const enrolls = useDemoList("ravand.enrolls");
  const list = enrolls.items as EnrollEntry[];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 3) errs.name = "Please write your full name.";
    if (!isEmail(email)) errs.email = "That email address is not valid.";
    const m = mobile.replace(/\s/g, "");
    if (!/^09\d{9}$/.test(m)) errs.mobile = "The mobile number must start with 09 and be 11 digits long.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setStep("summary");
  };

  const confirm = () => {
    const c = makeCode("RV", false);
    enrolls.add({
      code: c,
      courseId: course.id,
      courseTitle: course.title,
      name: name.trim(),
    });
    setLastCode(c);
    setStep("done");
  };

  const head: ReactNode = (
    <>
      <h3>Enroll in {course.title}</h3>
      <p className="enroll-price">{tomanEn(course.price)}</p>
      <p className="enroll-price-note">
        Payment in two installments is possible; full refund through the end of week two.
      </p>
    </>
  );

  const demoLine = (
    <p className="demo-note">
      This is a demo flow; no real payment or enrollment happens, and your data stays in this
      browser only.
    </p>
  );

  let body: ReactNode = null;

  if (step === "form") {
    body = (
      <>
        {head}
        <ul className="enroll-list">
          <li>Starts: {course.start}</li>
          <li>Length: {course.weeksLabel} — biweekly live session</li>
          <li>Level: {course.level}</li>
        </ul>
        <form className="enroll-form" onSubmit={submit} noValidate>
          <Field label="Full name" error={errors.name} required>
            <input
              className="u-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
            />
          </Field>
          <Field label="Email" error={errors.email} required>
            <input
              className="u-input"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </Field>
          <Field label="Mobile number" error={errors.mobile} required>
            <input
              className="u-input"
              type="tel"
              dir="ltr"
              inputMode="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              autoComplete="tel"
              placeholder="0912…"
            />
          </Field>
          <button type="submit" className="btn btn-solid">
            Review and continue
          </button>
        </form>
        {demoLine}
      </>
    );
  } else if (step === "summary") {
    body = (
      <>
        {head}
        <div className="summary">
          <div className="summary-row">
            <span>Name</span>
            <span>{name.trim()}</span>
          </div>
          <div className="summary-row">
            <span>Email</span>
            <span dir="ltr">{email.trim()}</span>
          </div>
          <div className="summary-row">
            <span>Mobile</span>
            <span dir="ltr">{mobile.replace(/\s/g, "")}</span>
          </div>
          <div className="summary-row">
            <span>Course</span>
            <span>{course.title}</span>
          </div>
          <div className="summary-row">
            <span>Starts</span>
            <span>{course.start}</span>
          </div>
          <div className="summary-row">
            <span>Fee</span>
            <span>{tomanEn(course.price)}</span>
          </div>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-solid" onClick={confirm}>
            Confirm and get my enrollment code
          </button>
          <button type="button" className="btn btn-line" onClick={() => setStep("form")}>
            Back to the form
          </button>
        </div>
        {demoLine}
      </>
    );
  } else {
    body = (
      <>
        <div className="ok-note" role="status">
          <p>
            Your demo enrollment in “{course.title}” is recorded. Tracking code: <b>{lastCode}</b>
          </p>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 6 }}>
            In the real version, the first session's invitation reaches your inbox within 24 hours.
          </p>
        </div>
        <div className="form-actions" style={{ marginTop: 14 }}>
          <button
            type="button"
            className="btn btn-line"
            onClick={() => {
              setStep("form");
              setLastCode(null);
            }}
          >
            Run another demo enrollment
          </button>
        </div>
        {demoLine}
      </>
    );
  }

  return (
    <div className="enroll-box">
      {body}
      <section className="my-enrolls" aria-label="My enrollments">
        <h3>My enrollments</h3>
        {!enrolls.ready ? null : list.length === 0 ? (
          <p className="my-empty">
            No enrollments yet; finish the demo flow and your code will stay right here.
          </p>
        ) : (
          <ul>
            {list.map((e) => (
              <li key={e.id}>
                <span className="my-meta">
                  <b>{e.courseTitle}</b>
                  <span className="my-sub">
                    {e.code} — {enDate(e.createdAt)}
                  </span>
                </span>
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => enrolls.remove(e.id)}
                  aria-label={`Cancel the demo enrollment in ${e.courseTitle}`}
                >
                  Cancel
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ---------- FAQ: accordion with search ---------- */

export function FaqSearch() {
  const [q, setQ] = useState("");
  const norm = (s: string) => s.replace(/[\u200c\u200f\u200e]/g, "").toLowerCase();
  const query = norm(q.trim());
  const list =
    query === ""
      ? faqs
      : faqs.filter((f) => norm(f.q).includes(query) || norm(f.a).includes(query));

  return (
    <div>
      <div className="faq-search">
        <div style={{ flex: 1, minWidth: 220, maxWidth: 400 }}>
          <Field label="Search the questions">
            <input
              className="u-input faq-input"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="e.g. certificate, installments, refund"
            />
          </Field>
        </div>
        <p className="count-line" aria-live="polite">
          {query === "" ? (
            <>
              All {faqs.length} questions
            </>
          ) : (
            <>
              {list.length} questions found
            </>
          )}
        </p>
      </div>

      {list.length === 0 ? (
        <div className="empty">
          <p>No question matches that phrase.</p>
          <p>If your answer isn't here, ask on the track advising page; we reply within two business days.</p>
          <Link href="/en/ravand-academy/contact/" className="btn btn-line">
            Go to track advising
          </Link>
        </div>
      ) : (
        <Accordion
          itemClass="acc-item"
          titleClass="acc-btn"
          panelClass="acc-panel"
          items={list.map((f, i) => ({
            id: `f${i + 1}`,
            title: f.q,
            content: <p style={{ maxWidth: "60ch" }}>{f.a}</p>,
          }))}
        />
      )}
    </div>
  );
}

/* ---------- track advising form ---------- */

export function AdvisorForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [track, setTrack] = useState(contactData.tracks[3]);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 3) errs.name = "Please write your full name.";
    if (!isEmail(email)) errs.email = "That email address is not valid.";
    if (message.trim().length < 15)
      errs.message = "Write a few more sentences so we can give you useful advice.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setCode(makeCode("RV-311", false));
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>
          Your track advising request is in. Tracking code: <b>{code}</b>
        </p>
        <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 6 }}>
          Within two business days we will email you the first times we can call.
        </p>
        <p className="demo-note">
          This form is a demo; no real reply is sent and your data stays in this browser only.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="enroll-form" style={{ marginTop: 0 }}>
      <Field label="Full name" error={errors.name} required>
        <input
          className="u-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
        />
      </Field>
      <Field label="Email" error={errors.email} required>
        <input
          className="u-input"
          type="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
      </Field>
      <Field label="Track you're interested in">
        <select className="u-select" value={track} onChange={(e) => setTrack(e.target.value)}>
          {contactData.tracks.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field label="Where you are now, and your question" error={errors.message} required>
        <textarea
          className="u-textarea"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="e.g. I've done five years of accounting and want to move into data analysis."
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        Send my advising request
      </button>
      <p className="demo-note" style={{ marginTop: 0 }}>
        This form is a demo; no real reply is sent.
      </p>
    </form>
  );
}
