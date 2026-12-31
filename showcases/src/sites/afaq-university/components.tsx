"use client";

/* Site-specific components for دانشگاه آفاق (client island). */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import {
  DemoFooter,
  Field,
  FaNum,
  isEmail,
  Lightbox,
  Accordion,
  useLocalStorage,
  cn,
} from "@/lib/ui";
import { useDemoList, makeCode } from "@/lib/demo";
import {
  admissionSteps,
  brand,
  contact,
  nav,
  news,
  newsTypes,
  type FieldProgram,
  type NewsItem,
} from "./content";

/* ---------- top bar ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/afaq-university/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            آ
          </span>
          <span className="brand-name">
            دانشگاه آفاق
            <small>اصفهان — از ۱۳۸۹</small>
          </span>
        </Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-label="باز و بسته کردن فهرست"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
        <nav className={cn("nav-links", open && "open")} aria-label="فهرست اصلی">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={pathname === n.href ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {n.label}
            </Link>
          ))}
          <Link href="/afaq-university/contact/" className="nav-cta" onClick={() => setOpen(false)}>
            پرسش از پذیرش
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
      <div className="u-container">
        <div className="foot-grid">
          <div>
            <p className="foot-brand">{brand.name}</p>
            <p className="foot-tag">{brand.tagline}</p>
            <p className="foot-note">از سال {brand.since} در {brand.city}؛ مقطع کارشناسی</p>
          </div>
          <div>
            <p className="foot-title">صفحات</p>
            {nav.map((n) => (
              <Link key={n.href} href={n.href}>
                {n.label}
              </Link>
            ))}
            <Link href="/afaq-university/contact/">تماس</Link>
          </div>
          <div>
            <p className="foot-title">دفتر پذیرش</p>
            <a href={`tel:${contact.phone.replace(/[^\d]/g, "")}`}>{contact.phone}</a>
            <a href={`mailto:${contact.email}`} dir="ltr" style={{ textAlign: "start" }}>
              {contact.email}
            </a>
            <p className="foot-note">{contact.hours}</p>
          </div>
        </div>
        <div className="foot-copy">
          <span>© ۱۴۰۴ دانشگاه آفاق، اصفهان</span>
          <DemoFooter siteName={brand.name} />
        </div>
      </div>
    </footer>
  );
}

/* ---------- admissions checklist (persisted) ---------- */

export function AdmissionsChecklist() {
  const [stored, update] = useLocalStorage<boolean[]>("afaq.checklist", []);
  const done0 = Array(admissionSteps.length).fill(false) as boolean[];
  const state = stored.length === admissionSteps.length ? stored : done0;
  const done = state.filter(Boolean).length;
  const total = admissionSteps.length;
  const complete = done === total;

  return (
    <fieldset className="check">
      <legend>چک‌لیست پذیرش ۱۴۰۴</legend>
      <p className="check-count" role="status">
        {complete ? (
          <>همهٔ <FaNum>{total}</FaNum> مرحله کامل شده</>
        ) : (
          <>
            <FaNum>{done}</FaNum> از <FaNum>{total}</FaNum> مرحله کامل شده
          </>
        )}
      </p>
      <div
        className="check-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-label="پیشرفت چک‌لیست پذیرش"
      >
        <div
          className="check-fill"
          style={{ transform: `scaleX(${total === 0 ? 0 : done / total})` }}
        />
      </div>
      <div className="check-items">
        {admissionSteps.map((s, i) => (
          <label key={s.num} className={cn("check-item", state[i] && "checked")}>
            <input
              type="checkbox"
              checked={state[i]}
              onChange={(e) => {
                const next = [...state];
                next[i] = e.target.checked;
                update(next);
              }}
            />
            <span>
              <b>
                مرحلهٔ <FaNum>{s.num}</FaNum> — {s.title}
              </b>
              <span>{s.check}</span>
            </span>
          </label>
        ))}
      </div>
      <div className="check-foot">
        <p style={{ color: "var(--muted)", fontSize: 12.5 }}>
          وضعیت چک‌لیست در همین مرورگر ذخیره می‌شود؛ دفعهٔ بعد ادامه می‌دهید.
        </p>
        <button type="button" className="check-reset" onClick={() => update(done0)}>
          بازنشانی چک‌لیست
        </button>
      </div>
    </fieldset>
  );
}

/* ---------- news archive with type filter ---------- */

export function NewsCard({ item }: { item: NewsItem }) {
  return (
    <article className="ncard">
      <div className="ncard-top">
        <span className="nbadge">{item.type}</span>
        <span className="ndate">{item.date}</span>
      </div>
      <h3>
        {item.href ? <Link href={item.href}>{item.title}</Link> : item.title}
      </h3>
      <p>{item.excerpt}</p>
    </article>
  );
}

export function NewsArchive() {
  const [type, setType] = useState<(typeof newsTypes)[number]>("همه");
  const list = type === "همه" ? news : news.filter((n) => n.type === type);

  return (
    <div>
      <div className="chips" role="group" aria-label="فیلتر اخبار بر اساس نوع">
        {newsTypes.map((t) => (
          <button
            key={t}
            type="button"
            className="chip"
            aria-pressed={type === t}
            onClick={() => setType(t)}
          >
            {t}
          </button>
        ))}
        <span className="chips-count" aria-live="polite">
          نمایش <FaNum>{list.length}</FaNum> مورد از <FaNum>{news.length}</FaNum>
        </span>
      </div>
      <div className="news-grid">
        {list.map((n) => (
          <NewsCard key={n.id} item={n} />
        ))}
      </div>
    </div>
  );
}

/* ---------- faculty fields accordion ---------- */

export function FieldsAccordion({ fields }: { fields: FieldProgram[] }) {
  return (
    <Accordion
      items={fields.map((f) => ({
        id: f.id,
        title: (
          <>
            <span className="acc-name">{f.name}</span>
            <span className="acc-x" aria-hidden="true">
              +
            </span>
          </>
        ),
        content: (
          <div className="acc-panel">
            <p>{f.desc}</p>
            <div className="acc-meta">
              <span>
                گروه: <b>{f.dept}</b>
              </span>
              <span>
                کل واحدها: <b>{f.units}</b>
              </span>
              <span>
                مقطع: <b>کارشناسی</b>
              </span>
            </div>
          </div>
        ),
      }))}
      itemClass="acc-item"
      titleClass="acc-title"
      defaultOpen={fields[0]?.id}
    />
  );
}

/* ---------- pardis gallery ---------- */

export function PardisGallery({
  photos,
}: {
  photos: Array<{ src: string; alt: string; caption?: string }>;
}) {
  return <Lightbox photos={photos} />;
}

/* ---------- contact / admissions question form ---------- */

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [kind, setKind] = useState(contact.form.kinds[0]);
  const [faculty, setFaculty] = useState(contact.form.faculties[4]);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);
  const { items, add, remove } = useDemoList("afaq.questions");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "نام و نام خانوادگی را کامل بنویسید.";
    if (!isEmail(email)) errs.email = "نشانی ایمیل معتبر نیست.";
    if (message.trim().length < 15)
      errs.message = "پرسش را کمی مفصل‌تر بنویسید تا پاسخ دقیق‌تری بدهیم.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("AF");
    add({ code: c, kind, name: name.trim() });
    setCode(c);
  };

  if (code) {
    return (
      <div>
        <div className="ok-note" role="status">
          <p>
            پرسش شما ثبت شد. کد پیگیری: <b>{code}</b>
          </p>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 8 }}>
            دفتر پذیرش معمولاً تا دو روز کاری پاسخ می‌دهد؛ در روزهای نزدیک به اعلام نتایج، تماس
            تلفنی سریع‌تر است.
          </p>
        </div>
        {items.length > 0 ? (
          <div className="q-list">
            {items.map((q) => (
              <div key={q.code} className="q-row">
                <span>
                  <code>{q.code}</code> — {String(q.kind)} ({String(q.name)})
                </span>
                <button type="button" onClick={() => remove(q.code)} aria-label={`حذف پرسش ${q.code}`}>
                  حذف
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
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
      <Field label="موضوع پرسش">
        <select className="u-select" value={kind} onChange={(e) => setKind(e.target.value)}>
          {contact.form.kinds.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </Field>
      <Field label="دانشکدهٔ مورد نظر">
        <select className="u-select" value={faculty} onChange={(e) => setFaculty(e.target.value)}>
          {contact.form.faculties.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </Field>
      <Field label="متن پرسش" error={errors.message} required>
        <textarea
          className="u-textarea"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        ثبت پرسش
      </button>
      <p style={{ color: "var(--muted)", fontSize: 12.5 }}>
        این فرم نمایشی است؛ پیگیری واقعی انجام نمی‌شود، اما کد و فهرست پرسش‌ها در همین مرورگر
        ذخیره می‌ماند.
      </p>
    </form>
  );
}
