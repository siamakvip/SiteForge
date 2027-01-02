"use client";

/* Site-specific components for Afaq University (client island) — English tree. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import {
  DemoFooter,
  Field,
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
} from "./content.en";

/* ---------- top bar ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/en/afaq-university/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            A
          </span>
          <span className="brand-name">
            Afaq University
            <small>Isfahan — since 2010</small>
          </span>
        </Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-label="Toggle menu"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
        <nav className={cn("nav-links", open && "open")} aria-label="Main menu">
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
          <Link href="/en/afaq-university/contact/" className="nav-cta" onClick={() => setOpen(false)}>
            Ask admissions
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
            <p className="foot-note">In {brand.city} since {brand.since}; undergraduate programs</p>
          </div>
          <div>
            <p className="foot-title">Pages</p>
            {nav.map((n) => (
              <Link key={n.href} href={n.href}>
                {n.label}
              </Link>
            ))}
            <Link href="/en/afaq-university/contact/">Contact</Link>
          </div>
          <div>
            <p className="foot-title">Admissions office</p>
            <a href={`tel:${contact.phone.replace(/[^\d]/g, "")}`}>{contact.phone}</a>
            <a href={`mailto:${contact.email}`} dir="ltr" style={{ textAlign: "start" }}>
              {contact.email}
            </a>
            <p className="foot-note">{contact.hours}</p>
          </div>
        </div>
        <div className="foot-copy">
          <span>© 2025 Afaq University, Isfahan</span>
          <DemoFooter siteName={brand.name} lang="en" />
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
      <legend>2025 admissions checklist</legend>
      <p className="check-count" role="status">
        {complete ? (
          <>All {total} steps complete</>
        ) : (
          <>
            {done} of {total} steps complete
          </>
        )}
      </p>
      <div
        className="check-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-label="Admissions checklist progress"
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
                Step {s.num} — {s.title}
              </b>
              <span>{s.check}</span>
            </span>
          </label>
        ))}
      </div>
      <div className="check-foot">
        <p style={{ color: "var(--muted)", fontSize: 12.5 }}>
          Checklist state is saved in this browser; you can continue next time.
        </p>
        <button type="button" className="check-reset" onClick={() => update(done0)}>
          Reset checklist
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
  const [type, setType] = useState<(typeof newsTypes)[number]>("All");
  const list = type === "All" ? news : news.filter((n) => n.type === type);

  return (
    <div>
      <div className="chips" role="group" aria-label="Filter news by type">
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
          Showing {list.length} of {news.length}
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
                Department: <b>{f.dept}</b>
              </span>
              <span>
                Total units: <b>{f.units}</b>
              </span>
              <span>
                Level: <b>Bachelor's</b>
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
    if (name.trim().length < 2) errs.name = "Please write your full name.";
    if (!isEmail(email)) errs.email = "Please enter a valid email address.";
    if (message.trim().length < 15)
      errs.message = "Please write your question in a little more detail so we can answer it precisely.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("AF", false);
    add({ code: c, kind, name: name.trim() });
    setCode(c);
  };

  if (code) {
    return (
      <div>
        <div className="ok-note" role="status">
          <p>
            Your question has been recorded. Tracking code: <b>{code}</b>
          </p>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 8 }}>
            The admissions office usually replies within two working days; close to results week,
            a phone call is faster.
          </p>
        </div>
        {items.length > 0 ? (
          <div className="q-list">
            {items.map((q) => (
              <div key={q.code} className="q-row">
                <span>
                  <code>{q.code}</code> — {String(q.kind)} ({String(q.name)})
                </span>
                <button type="button" onClick={() => remove(q.code)} aria-label={`Remove question ${q.code}`}>
                  Remove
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
      <Field label="Topic">
        <select className="u-select" value={kind} onChange={(e) => setKind(e.target.value)}>
          {contact.form.kinds.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </Field>
      <Field label="Faculty of interest">
        <select className="u-select" value={faculty} onChange={(e) => setFaculty(e.target.value)}>
          {contact.form.faculties.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </Field>
      <Field label="Your question" error={errors.message} required>
        <textarea
          className="u-textarea"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        Submit question
      </button>
      <p style={{ color: "var(--muted)", fontSize: 12.5 }}>
        This form is a demo; nothing is actually processed, but the code and the question list stay
        saved in this browser.
      </p>
    </form>
  );
}
