"use client";

/* Site-specific components for آکادمی رَوَند (client island).
 * همهٔ بخش‌های تعاملی: فهرست، فیلتر دوره‌ها، آکاردئون سیلابس،
 * جریان ثبت‌نام نمایشی، جست‌وجوی پرسش‌ها و فرم مشاورهٔ مسیر. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import {
  Accordion,
  DemoFooter,
  FaNum,
  Field,
  Reveal,
  cn,
  isEmail,
} from "@/lib/ui";
import { makeCode, toFaDigits, toman, useDemoList, type DemoEntry } from "@/lib/demo";
import {
  brand,
  contact as contactData,
  courses,
  faqs,
  hero as heroData,
  nav,
  statusLabel,
  syllabi,
  type Course,
} from "./content";

/* ---------- helpers ---------- */

function normPath(p: string): string {
  return p.replace(/\/+$/, "") || "/";
}

function latinDigits(v: string): string {
  return v
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

function faDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("fa-IR");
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
    return path === h || (h !== "/ravand-academy" && path.startsWith(h + "/"));
  };

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/ravand-academy/" className="brand" aria-label="آکادمی رَوَند — خانه">
          <span className="brand-mark" aria-hidden="true" />
          رَوَند
          <small>آکادمی سه مسیر</small>
        </Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-label={open ? "بستن فهرست" : "باز کردن فهرست"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
        <nav className={cn("nav-links", open && "open")} aria-label="فهرست اصلی">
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
          <Link href="/ravand-academy/contact/" className="nav-cta" onClick={() => setOpen(false)}>
            مشاورهٔ مسیر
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
            <DemoFooter siteName={brand.name} />
          </div>
        </div>
        <div>
          <p className="foot-title">صفحات</p>
          {nav.map((n) => (
            <Link key={n.href} href={n.href}>
              {n.label}
            </Link>
          ))}
          <Link href="/ravand-academy/contact/">مشاورهٔ مسیر</Link>
        </div>
        <div>
          <p className="foot-title">گفت‌وگو</p>
          <a href={`mailto:${brand.email}`} dir="ltr" style={{ textAlign: "start" }}>
            {brand.email}
          </a>
          <p className="foot-muted" style={{ marginTop: 6, fontSize: 12.5 }}>
            {brand.hours} — پاسخ ایمیل معمولاً تا یک روز کاری.
          </p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- نوار هفته‌ها ---------- */

export function WeekStrip({ n }: { n: number }) {
  return (
    <ol className="week-strip" aria-label={`نوار هفته‌ها؛ ${toFaDigits(n)} هفته با تکلیف بازخوردشده`}>
      {Array.from({ length: n }, (_, i) => (
        <li key={i}>
          <b>{toFaDigits(i + 1)}</b>
          <span>هفته</span>
        </li>
      ))}
    </ol>
  );
}

/* ---------- کارت بلند دوره ---------- */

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
            <dt>شروع</dt>
            <dd>{course.start}</dd>
          </div>
          <div>
            <dt>هزینه</dt>
            <dd>{toman(course.price)}</dd>
          </div>
          <div>
            <dt>طول دوره</dt>
            <dd>{course.weeksLabel}</dd>
          </div>
        </dl>
        {course.href ? (
          <Link href={course.href} className="ccard-link">
            سیلابس کامل و ثبت‌نام
          </Link>
        ) : (
          <Link href="/ravand-academy/contact/" className="ccard-link">
            پرس‌وجو دربارهٔ این دوره
          </Link>
        )}
      </div>
    </article>
  );
}

/* ---------- فیلتر دوره‌ها ---------- */

const PATH_OPTIONS = ["همه", "داده", "محصول", "نوشتن برای وب"] as const;
const LEVEL_OPTIONS = ["همه", "مقدماتی", "متوسط", "پیشرفته"] as const;
const STATUS_OPTIONS = ["همه", "open", "full"] as const;

type PathOpt = (typeof PATH_OPTIONS)[number];
type LevelOpt = (typeof LEVEL_OPTIONS)[number];
type StatusOpt = (typeof STATUS_OPTIONS)[number];

const STATUS_TEXT: Record<StatusOpt, string> = {
  "همه": "همه",
  open: "ثبت‌نام باز",
  full: "تکمیل ظرفیت",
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
    <div className="chip-group" role="group" aria-label={`فیلتر ${label}`}>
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
  const [path, setPath] = useState<PathOpt>("همه");
  const [level, setLevel] = useState<LevelOpt>("همه");
  const [status, setStatus] = useState<StatusOpt>("همه");

  const list = courses.filter(
    (c) =>
      (path === "همه" || c.pathLabel === path) &&
      (level === "همه" || c.level === level) &&
      (status === "همه" || c.status === status),
  );

  const reset = () => {
    setPath("همه");
    setLevel("همه");
    setStatus("همه");
  };

  return (
    <div>
      <div className="filters">
        <ChipGroup
          label="مسیر"
          options={PATH_OPTIONS}
          value={path}
          onChange={(v) => setPath(v as PathOpt)}
          textOf={(v) => v}
        />
        <ChipGroup
          label="سطح"
          options={LEVEL_OPTIONS}
          value={level}
          onChange={(v) => setLevel(v as LevelOpt)}
          textOf={(v) => v}
        />
        <ChipGroup
          label="وضعیت ثبت‌نام"
          options={STATUS_OPTIONS}
          value={status}
          onChange={(v) => setStatus(v as StatusOpt)}
          textOf={(v) => STATUS_TEXT[v as StatusOpt]}
        />
        <p className="count-line" aria-live="polite">
          {list.length === courses.length ? (
            <>
              همهٔ <FaNum>{courses.length}</FaNum> دوره
            </>
          ) : list.length === 0 ? (
            "دوره‌ای برای نمایش نیست"
          ) : (
            <>
              <FaNum>{list.length}</FaNum> دوره از <FaNum>{courses.length}</FaNum> دوره
            </>
          )}
        </p>
      </div>

      <div aria-live="polite">
        {list.length === 0 ? (
          <div className="empty">
            <p>با این ترکیب فیلتر، دوره‌ای پیدا نشد.</p>
            <p>
              مثلاً دورهٔ «داده و بازرگانی» هم مقدماتی است و هم ثبت‌نام باز دارد؛ فیلترها را
              کم‌تر سخت کنید.
            </p>
            <button type="button" className="btn btn-line" onClick={reset}>
              پاک کردن فیلترها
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

/* ---------- خانه: هیرو با کارت دورهٔ در حال ثبت‌نام ---------- */

export function HomeHero({ course }: { course: Course }) {
  return (
    <div className="u-container hero">
      <div className="hero-copy">
        <p className="kicker">{heroData.kicker}</p>
        <h1>
          ما شاگرد می‌پرورانیم،
          <br />
          نه گواهی.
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
          <Link href="/ravand-academy/courses/" className="btn btn-solid">
            دیدن دوره‌ها
          </Link>
          <Link href="/ravand-academy/contact/" className="btn btn-line">
            مشاورهٔ مسیر
          </Link>
        </div>
      </div>

      <aside className="opencard" aria-label="دورهٔ در حال ثبت‌نام">
        <p className="opencard-label">دورهٔ در حال ثبت‌نام</p>
        <h2>
          <Link href={course.href ?? "/ravand-academy/courses/"}>{course.title}</Link>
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
            <dt>شروع</dt>
            <dd>{course.start}</dd>
          </div>
          <div>
            <dt>هزینه</dt>
            <dd>{toman(course.price)}</dd>
          </div>
          <div>
            <dt>ظرفیت</dt>
            <dd>
              <FaNum>{brand.capacity}</FaNum> نفر
            </dd>
          </div>
        </dl>
        <Link href={course.href ?? "/ravand-academy/courses/"} className="btn btn-solid">
          سیلابس هفته‌به‌هفته
        </Link>
      </aside>
    </div>
  );
}

/* ---------- آکاردئون سیلابس ---------- */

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
            <span className="wk-chip">هفتهٔ {toFaDigits(i + 1)}</span>
            <span className="syllabus-title">{w.title}</span>
            <span className="syllabus-deliv">تکلیف بازخوردشده</span>
          </span>
        ),
        content: (
          <div className="syllabus-body">
            <p className="syllabus-topics-label">موضوع‌های این هفته</p>
            <ul>
              {w.topics.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <p className="syllabus-deliv-full">
              <b>تکلیف هفته: </b>
              {w.deliverable}
            </p>
          </div>
        ),
      }))}
    />
  );
}

/* ---------- جریان ثبت‌نام نمایشی ---------- */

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
    if (name.trim().length < 3) errs.name = "نام و نام خانوادگی را کامل بنویسید.";
    if (!isEmail(email)) errs.email = "ایمیل معتبر نیست.";
    const m = latinDigits(mobile).replace(/\s/g, "");
    if (!/^09\d{9}$/.test(m)) errs.mobile = "شمارهٔ همراه باید با ۰۹ شروع شود و ۱۱ رقم باشد.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setStep("summary");
  };

  const confirm = () => {
    const c = makeCode("RV");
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
      <h3>ثبت‌نام دورهٔ {course.title}</h3>
      <p className="enroll-price">{toman(course.price)}</p>
      <p className="enroll-price-note">
        پرداخت در دو قسط ممکن است؛ تا پایان هفتهٔ دوم بازگشت کامل هزینه.
      </p>
    </>
  );

  const demoLine = (
    <p className="demo-note">
      این جریان نمایشی است؛ پرداخت و ثبت‌نام واقعی انجام نمی‌شود و داده‌ها فقط در مرورگر شما
      می‌ماند.
    </p>
  );

  let body: ReactNode = null;

  if (step === "form") {
    body = (
      <>
        {head}
        <ul className="enroll-list">
          <li>شروع: {course.start}</li>
          <li>طول دوره: {course.weeksLabel} — جلسهٔ زندهٔ دوهفتگی</li>
          <li>سطح: {course.level}</li>
        </ul>
        <form className="enroll-form" onSubmit={submit} noValidate>
          <Field label="نام و نام خانوادگی" error={errors.name} required>
            <input
              className="u-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
            />
          </Field>
          <Field label="ایمیل" error={errors.email} required>
            <input
              className="u-input"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </Field>
          <Field label="شمارهٔ همراه" error={errors.mobile} required>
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
            بررسی و ادامه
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
            <span>نام</span>
            <span>{name.trim()}</span>
          </div>
          <div className="summary-row">
            <span>ایمیل</span>
            <span dir="ltr">{email.trim()}</span>
          </div>
          <div className="summary-row">
            <span>همراه</span>
            <span dir="ltr">{latinDigits(mobile).replace(/\s/g, "")}</span>
          </div>
          <div className="summary-row">
            <span>دوره</span>
            <span>{course.title}</span>
          </div>
          <div className="summary-row">
            <span>شروع</span>
            <span>{course.start}</span>
          </div>
          <div className="summary-row">
            <span>هزینه</span>
            <span>{toman(course.price)}</span>
          </div>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-solid" onClick={confirm}>
            تأیید و دریافت کد ثبت‌نام
          </button>
          <button type="button" className="btn btn-line" onClick={() => setStep("form")}>
            بازگشت به فرم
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
            ثبت‌نام نمایشی شما در دورهٔ «{course.title}» ثبت شد. کد پیگیری: <b>{lastCode}</b>
          </p>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 6 }}>
            در نسخهٔ واقعی، دعوت‌نامهٔ جلسهٔ اول تا ۲۴ ساعت بعد به ایمیل شما می‌آید.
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
            ثبت‌نام نمایشی دیگر
          </button>
        </div>
        {demoLine}
      </>
    );
  }

  return (
    <div className="enroll-box">
      {body}
      <section className="my-enrolls" aria-label="ثبت‌نام‌های من">
        <h3>ثبت‌نام‌های من</h3>
        {!enrolls.ready ? null : list.length === 0 ? (
          <p className="my-empty">
            هنوز ثبت‌نامی ندارید؛ پس از تکمیل جریان نمایشی، کد شما همین‌جا می‌ماند.
          </p>
        ) : (
          <ul>
            {list.map((e) => (
              <li key={e.id}>
                <span className="my-meta">
                  <b>{e.courseTitle}</b>
                  <span className="my-sub">
                    {e.code} — {faDate(e.createdAt)}
                  </span>
                </span>
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => enrolls.remove(e.id)}
                  aria-label={`لغو ثبت‌نام نمایشی ${e.courseTitle}`}
                >
                  لغو
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ---------- پرسش‌ها: آکاردئون با جست‌وجو ---------- */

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
          <Field label="جست‌وجو در پرسش‌ها">
            <input
              className="u-input faq-input"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="مثلاً گواهی، قسط، بازگشت هزینه"
            />
          </Field>
        </div>
        <p className="count-line" aria-live="polite">
          {query === "" ? (
            <>
              همهٔ <FaNum>{faqs.length}</FaNum> پرسش
            </>
          ) : (
            <>
              <FaNum>{list.length}</FaNum> پرسش پیدا شد
            </>
          )}
        </p>
      </div>

      {list.length === 0 ? (
        <div className="empty">
          <p>پرسشی با این عبارت پیدا نشد.</p>
          <p>اگر پاسخ‌تان اینجا نبود، در صفحهٔ مشاورهٔ مسیر بپرسید؛ تا دو روز کاری پاسخ می‌دهیم.</p>
          <Link href="/ravand-academy/contact/" className="btn btn-line">
            رفتن به مشاورهٔ مسیر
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

/* ---------- فرم مشاورهٔ مسیر ---------- */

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
    if (name.trim().length < 3) errs.name = "نام را کامل بنویسید.";
    if (!isEmail(email)) errs.email = "ایمیل معتبر نیست.";
    if (message.trim().length < 15)
      errs.message = "چند جملهٔ بیشتر بنویسید تا بتوانیم مشاورهٔ دقیقی بدهیم.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setCode(makeCode("RV-۳۱۱"));
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>
          درخواست مشاورهٔ مسیر ثبت شد. کد پیگیری: <b>{code}</b>
        </p>
        <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 6 }}>
          تا دو روز کاری، اولین زمان تماس تلفنی را با ایمیل می‌گوییم.
        </p>
        <p className="demo-note">
          این فرم نمایشی است؛ هیچ پاسخ واقعی ارسال نمی‌شود و داده‌ها فقط در مرورگر شما می‌ماند.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="enroll-form" style={{ marginTop: 0 }}>
      <Field label="نام و نام خانوادگی" error={errors.name} required>
        <input
          className="u-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
        />
      </Field>
      <Field label="ایمیل" error={errors.email} required>
        <input
          className="u-input"
          type="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
      </Field>
      <Field label="مسیر موردنظر">
        <select className="u-select" value={track} onChange={(e) => setTrack(e.target.value)}>
          {contactData.tracks.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field label="وضعیت فعلی و پرسش شما" error={errors.message} required>
        <textarea
          className="u-textarea"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="مثلاً: پنج سال حسابداری کار کرده‌ام و می‌خواهم به سمت تحلیل داده بروم."
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        ارسال درخواست مشاوره
      </button>
      <p className="demo-note" style={{ marginTop: 0 }}>
        این فرم نمایشی است؛ پاسخ واقعی ارسال نمی‌شود.
      </p>
    </form>
  );
}
