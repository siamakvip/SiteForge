"use client";

/* Site-specific client components for Par Creative Agency (client island) — English tree.
 * Logic, form state machine, tracking codes and localStorage keys are identical to the Persian tree. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type FocusEvent, type FormEvent, type MouseEvent } from "react";
import { Menu, X } from "lucide-react";
import { DemoFooter, Field, isEmail, cn } from "@/lib/ui";
import { makeCode, useDemoList } from "@/lib/demo";
import { brand, brief, contact, nav, works, type Work } from "./content.en";

const clean = (s: string) => s.replace(/\/+$/, "") || "/";

/* ---------- top bar ---------- */

export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const here = clean(pathname ?? "");

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/en/par-agency/" className="brand">
          <span className="brand-word">
            Par<b>.</b>
          </span>
          <span className="brand-tag">Creative Agency</span>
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
          {nav.map((n) => {
            const target = clean(n.href);
            const current =
              here === target || (target !== "/en/par-agency" && here.startsWith(target + "/"));
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={current ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {n.label}
              </Link>
            );
          })}
          <Link href="/en/par-agency/brief/" className="nav-cta" onClick={() => setOpen(false)}>
            Brief form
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
          <p className="foot-brand">
            Par<b>.</b>
          </p>
          <p className="foot-tag">{brand.tagline}</p>
          <div style={{ marginTop: 18 }}>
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
          <Link href="/en/par-agency/brief/">Brief form</Link>
        </div>
        <div>
          <p className="foot-title">Contact</p>
          <a href={`tel:${contact.phoneTel}`}>{contact.phone}</a>
          <a href={`mailto:${contact.email}`} dir="ltr" style={{ textAlign: "start" }}>
            {contact.email}
          </a>
          <p className="foot-hours">{contact.hours}</p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- work index: filter chips + rows + hover-preview ---------- */

const CATS = ["All", "Food", "Fintech", "Culture"] as const;
type Cat = (typeof CATS)[number];

type RowHandlers = {
  onMouseEnter: (e: MouseEvent) => void;
  onMouseMove: (e: MouseEvent) => void;
  onMouseLeave: () => void;
  onFocus: (e: FocusEvent) => void;
  onBlur: () => void;
};

export function WorkIndex({ items, filters = true }: { items: Work[]; filters?: boolean }) {
  const [cat, setCat] = useState<Cat>("All");
  const [preview, setPreview] = useState<Work | null>(null);
  const fineRef = useRef(false);
  const floatRef = useRef<HTMLDivElement>(null);
  const posRef = useRef({ x: 0, y: 0 });

  const place = (x: number, y: number) => {
    const el = floatRef.current;
    if (!el || typeof window === "undefined") return;
    const w = 300;
    const h = 250;
    const nx = Math.min(Math.max(x - w / 2, 10), Math.max(window.innerWidth - w - 10, 10));
    const ny = Math.min(Math.max(y + 26, 10), Math.max(window.innerHeight - h - 10, 10));
    el.style.transform = `translate3d(${nx}px, ${ny}px, 0)`;
  };

  /* hover-preview works only with fine pointer AND motion allowed */
  useEffect(() => {
    const hover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      fineRef.current = hover.matches && !reduced.matches;
      if (!fineRef.current) setPreview(null);
    };
    update();
    hover.addEventListener("change", update);
    reduced.addEventListener("change", update);
    return () => {
      hover.removeEventListener("change", update);
      reduced.removeEventListener("change", update);
    };
  }, []);

  /* position the float as soon as it mounts (mouseenter / focus) */
  useEffect(() => {
    if (preview && fineRef.current && floatRef.current) {
      place(posRef.current.x, posRef.current.y);
    }
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [preview]);

  const rowHandlers = (w: Work): RowHandlers => ({
    onMouseEnter: (e) => {
      if (!fineRef.current) return;
      posRef.current = { x: e.clientX, y: e.clientY };
      setPreview(w);
    },
    onMouseMove: (e) => {
      if (!fineRef.current) return;
      posRef.current = { x: e.clientX, y: e.clientY };
      place(e.clientX, e.clientY);
    },
    onMouseLeave: () => setPreview(null),
    onFocus: (e) => {
      if (!fineRef.current) return;
      const r = e.currentTarget.getBoundingClientRect();
      posRef.current = { x: r.left + r.width / 2, y: r.top + r.height };
      setPreview(w);
    },
    onBlur: () => setPreview(null),
  });

  const list = cat === "All" ? items : items.filter((w) => w.cat === cat);

  return (
    <div>
      {filters ? (
        <div className="chips" role="group" aria-label="Filter work by field">
          {CATS.map((c) => (
            <button
              key={c}
              type="button"
              className="chip"
              aria-pressed={cat === c}
              onClick={() => setCat(c)}
            >
              {c}
            </button>
          ))}
        </div>
      ) : null}
      <p className="work-count" aria-live="polite">
        Showing {list.length} of {items.length} projects
      </p>
      <div className="work-list">
        {list.map((w) => (
          <WorkRowLink key={w.num} w={w} handlers={rowHandlers(w)} />
        ))}
      </div>
      {preview ? (
        <div ref={floatRef} className="work-float" aria-hidden="true">
          <img src={preview.img} alt="" width={preview.imgW} height={preview.imgH} />
          <span className="work-float-cap">
            {preview.name} — {preview.client}
          </span>
        </div>
      ) : null}
    </div>
  );
}

function WorkRowLink({ w, handlers }: { w: Work; handlers: RowHandlers }) {
  const inner = (
    <>
      <span className="work-num">{w.num}</span>
      <img
        className="work-thumb"
        src={w.img}
        alt={`Campaign cover of ${w.name} for ${w.client}`}
        loading="lazy"
        width={w.imgW}
        height={w.imgH}
      />
      <span className="work-main">
        <span className="work-name">{w.name}</span>
        <span className="work-client">{w.client}</span>
        {w.href ? <span className="work-tag">Full case study on this site</span> : null}
      </span>
      <span className="work-meta">
        <span>{w.cat}</span>
        <span>{w.year}</span>
      </span>
      <span className="work-arrow" aria-hidden="true">
        →
      </span>
    </>
  );
  if (w.href) {
    return (
      <Link href={w.href} className={cn("work-row", w.featured && "featured")} {...handlers}>
        {inner}
      </Link>
    );
  }
  return (
    <div className={cn("work-row", w.featured && "featured")} {...handlers}>
      {inner}
    </div>
  );
}

/* ---------- brief form ---------- */

type BriefValues = {
  name: string;
  email: string;
  brand: string;
  field: string;
  budget: string;
  timeline: string;
  detail: string;
};

const EMPTY_BRIEF: BriefValues = {
  name: "",
  email: "",
  brand: "",
  field: brief.fields[0],
  budget: brief.budgets[3],
  timeline: brief.timelines[1],
  detail: "",
};

export function BriefForm() {
  const [v, setV] = useState<BriefValues>(EMPTY_BRIEF);
  const [errors, setErrors] = useState<Partial<Record<keyof BriefValues, string>>>({});
  const [code, setCode] = useState<string | null>(null);
  const { items, add, remove, ready } = useDemoList("par.briefs");

  const set =
    (k: keyof BriefValues) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setV({ ...v, [k]: e.target.value });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Partial<Record<keyof BriefValues, string>> = {};
    if (v.name.trim().length < 2) errs.name = "Please write your full name.";
    if (!isEmail(v.email)) errs.email = "That email address does not look valid.";
    if (v.brand.trim().length < 2) errs.brand = "Please write your brand name.";
    if (v.detail.trim().length < 30) errs.detail = "Write at least thirty characters; one line is enough.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("PR", false);
    add({ code: c, brand: v.brand.trim(), field: v.field });
    setCode(c);
  };

  if (code) {
    return (
      <div>
        <div className="ok-note" role="status">
          <p>
            <b>Brief received — we will get back to you within 48 working hours.</b>
          </p>
          <p>
            Tracking code: <b className="code">{code}</b>
          </p>
          <p className="ok-muted">
            If you hear nothing by then, check the “Promotions” folder in your inbox; filters
            sometimes swallow the most honest emails.
          </p>
          <button
            type="button"
            className="btn"
            style={{ marginTop: 10 }}
            onClick={() => {
              setV(EMPTY_BRIEF);
              setErrors({});
              setCode(null);
            }}
          >
            Submit another brief
          </button>
        </div>
        <SavedBriefs items={items} ready={ready} onRemove={remove} />
      </div>
    );
  }

  return (
    <div>
      <form onSubmit={submit} noValidate>
        <Field label="Name" error={errors.name} required>
          <input className="u-input" value={v.name} onChange={set("name")} autoComplete="name" />
        </Field>
        <Field label="Email" error={errors.email} required>
          <input
            className="u-input"
            type="email"
            dir="ltr"
            value={v.email}
            onChange={set("email")}
            autoComplete="email"
          />
        </Field>
        <Field label="Brand or company name" error={errors.brand} required>
          <input
            className="u-input"
            value={v.brand}
            onChange={set("brand")}
            autoComplete="organization"
          />
        </Field>
        <Field label="Field">
          <select className="u-select" value={v.field} onChange={set("field")}>
            {brief.fields.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </Field>
        <Field label="Approximate budget">
          <select className="u-select" value={v.budget} onChange={set("budget")}>
            {brief.budgets.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </Field>
        <Field label="Timeline">
          <select className="u-select" value={v.timeline} onChange={set("timeline")}>
            {brief.timelines.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Field>
        <Field label="Short project description" error={errors.detail} required>
          <textarea
            className="u-textarea"
            value={v.detail}
            onChange={set("detail")}
            placeholder="What the product is, who it is for, and which one is the core problem."
          />
        </Field>
        <button type="submit" className="btn btn-solid">
          Send the brief
        </button>
        <p className="form-note">This form is a demo; nothing is actually sent.</p>
      </form>
      <SavedBriefs items={items} ready={ready} onRemove={remove} />
    </div>
  );
}

function SavedBriefs({
  items,
  ready,
  onRemove,
}: {
  items: Array<{ id: string; code: string; brand?: unknown; field?: unknown }>;
  ready: boolean;
  onRemove: (id: string) => void;
}) {
  if (!ready || items.length === 0) return null;
  return (
    <div className="brief-list">
      <h3>My briefs</h3>
      {items.map((it) => (
        <div key={it.id} className="brief-item">
          <code>{it.code}</code>
          <span className="brief-meta">
            {typeof it.brand === "string" ? it.brand : ""}
            {typeof it.field === "string" ? ` — ${it.field}` : ""}
          </span>
          <button
            type="button"
            onClick={() => onRemove(it.id)}
            aria-label={`Delete brief ${it.code}`}
          >
            Delete
          </button>
        </div>
      ))}
    </div>
  );
}
