"use client";

/* Site-specific client components for Rokh Studio — English tree. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { DemoFooter, Field, Modal, isEmail, cn } from "@/lib/ui";
import { makeCode, useDemoList } from "@/lib/demo";
import { brand, contact, nav, workCats, type WorkCat, type WorkRow } from "./content.en";

/* ---------- helpers ---------- */

function normPath(p: string): string {
  return p.length > 1 ? p.replace(/\/+$/, "") : p;
}

/* ---------- top bar ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const current = normPath(pathname ?? "");

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/en/rokh-studio/" className="brand">
          <span className="brand-name">Rokh Studio</span>
          <span className="brand-tag">Branding &amp; digital product — RK</span>
        </Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-controls="rokh-nav"
          aria-label="Toggle menu"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
        <nav
          id="rokh-nav"
          className={cn("nav-links", open && "open")}
          aria-label="Main menu"
        >
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={normPath(n.href) === current ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {n.label}
            </Link>
          ))}
          <Link href="/en/rokh-studio/contact/" className="nav-cta" onClick={() => setOpen(false)}>
            Contact
          </Link>
        </nav>
      </div>
    </header>
  );
}

/* ---------- footer ---------- */

export function SiteFooter() {
  return (
    <footer className="sfooter">
      <div className="u-container foot-grid">
        <div>
          <p className="foot-brand">{brand.name}</p>
          <p className="foot-tagline">{brand.tagline}</p>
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
          <Link href="/en/rokh-studio/contact/">Contact</Link>
        </div>
        <div>
          <p className="foot-title">Contact</p>
          <a href={`tel:${contact.phone}`}>{contact.phone}</a>
          <a href={`mailto:${contact.email}`} dir="ltr" style={{ textAlign: "start" }}>
            {contact.email}
          </a>
          <p className="foot-title" style={{ marginTop: 12 }}>
            {contact.hours}
          </p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- work index table: filter + cursor-follow preview + modal ---------- */

type Filter = (typeof workCats)[number];

export function WorkTable({
  rows,
  filterable = false,
}: {
  rows: WorkRow[];
  filterable?: boolean;
}) {
  const [cat, setCat] = useState<Filter>("All");
  const [active, setActive] = useState<string | null>(null);
  const [imgRow, setImgRow] = useState<WorkRow | null>(null);
  const [openRow, setOpenRow] = useState<WorkRow | null>(null);
  const [previewEnabled, setPreviewEnabled] = useState(false);

  const previewRef = useRef<HTMLElement>(null);
  const posRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const hoverMq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const compute = () => setPreviewEnabled(hoverMq.matches && !motionMq.matches);
    compute();
    hoverMq.addEventListener("change", compute);
    motionMq.addEventListener("change", compute);
    return () => {
      hoverMq.removeEventListener("change", compute);
      motionMq.removeEventListener("change", compute);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const list = filterable && cat !== "All" ? rows.filter((r) => r.cat === (cat as WorkCat)) : rows;

  const applyPos = () => {
    const el = previewRef.current;
    if (!el) return;
    const w = 280;
    const h = 260;
    const maxX = (window.innerWidth || 1024) - w - 12;
    const maxY = (window.innerHeight || 800) - h - 12;
    const x = Math.min(Math.max(posRef.current.x + 28, 12), Math.max(maxX, 12));
    const y = Math.min(Math.max(posRef.current.y - 110, 12), Math.max(maxY, 12));
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };

  const onMove = (e: React.MouseEvent) => {
    posRef.current = { x: e.clientX, y: e.clientY };
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        applyPos();
      });
    }
  };

  return (
    <div>
      {filterable ? (
        <div className="fbar">
          <div className="fchips" role="group" aria-label="Filter projects by field">
            {workCats.map((c) => (
              <button
                key={c}
                type="button"
                className="fchip"
                aria-pressed={cat === c}
                onClick={() => {
                  setCat(c);
                  setActive(null);
                }}
              >
                {c}
              </button>
            ))}
          </div>
          <p className="fcount" role="status">
            {list.length} rows — {cat}
          </p>
        </div>
      ) : null}

      <div
        className="wtable"
        onMouseMove={previewEnabled ? onMove : undefined}
        onMouseLeave={() => setActive(null)}
      >
        <div className="whead" aria-hidden="true">
          <span>No.</span>
          <span>Project</span>
          <span>Field</span>
          <span>Year</span>
        </div>
        <div>
          {list.length === 0 ? (
            <p style={{ padding: "18px 0", color: "var(--muted)" }}>
              No projects recorded in this field yet.
            </p>
          ) : (
            list.map((r) => (
              <button
                key={r.num}
                type="button"
                className="wrow"
                onMouseEnter={() => {
                  setActive(r.num);
                  setImgRow(r);
                }}
                onMouseLeave={() => setActive(null)}
                onClick={() => setOpenRow(r)}
              >
                <span className="wnum">{r.num}</span>
                <span className="wmain">
                  <img
                    className="wthumb"
                    src={r.cover}
                    alt={r.coverAlt}
                    loading="lazy"
                    width={900}
                    height={675}
                  />
                  <span className="wname">{r.name}</span>
                  <span className="wsub">
                    {r.cat} · {r.year}
                  </span>
                </span>
                <span className="wcat-cell">{r.cat}</span>
                <span className="wyear-cell">{r.year}</span>
              </button>
            ))
          )}
        </div>

        {previewEnabled && imgRow ? (
          <figure
            ref={previewRef}
            className={cn("wpreview", active !== null && "on")}
            aria-hidden="true"
          >
            <img src={imgRow.cover} alt="" width={900} height={675} />
            <figcaption>
              {imgRow.num} — {imgRow.name} — {imgRow.cat}
            </figcaption>
          </figure>
        ) : null}
      </div>

      <Modal
        open={openRow !== null}
        onClose={() => setOpenRow(null)}
        title={openRow ? `${openRow.num} — ${openRow.name}` : ""}
      >
        {openRow ? (
          <div className="pmodal">
            <img src={openRow.cover} alt={openRow.coverAlt} width={900} height={675} />
            <p className="psum">{openRow.summary}</p>
            <div className="pspec">
              <div>
                <span className="pk">Field</span>
                <span className="pv">{openRow.cat}</span>
              </div>
              <div>
                <span className="pk">Year</span>
                <span className="pv">{openRow.year}</span>
              </div>
              <div>
                <span className="pk">Duration</span>
                <span className="pv">{openRow.duration}</span>
              </div>
              <div>
                <span className="pk">Scope</span>
                <span className="pv">{openRow.scope.join(", ")}</span>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

/* ---------- contact form: budget select + validation + demo code ---------- */

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [kind, setKind] = useState(contact.kinds[0]);
  const [budget, setBudget] = useState(contact.budgets[0]);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);
  const { items, add, remove, ready } = useDemoList("rokh.projects");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Please enter your full name.";
    if (!isEmail(email)) errs.email = "Please enter a valid email address.";
    if (message.trim().length < 15) errs.message = "A few more sentences will help us reply accurately.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("RK", false);
    add({ code: c, kind, budget, name: name.trim() });
    setCode(c);
  };

  const reset = () => {
    setCode(null);
    setName("");
    setEmail("");
    setKind(contact.kinds[0]);
    setBudget(contact.budgets[0]);
    setMessage("");
    setErrors({});
  };

  if (code) {
    return (
      <div>
        <div className="u-ok" role="status">
          <p>
            Your request has been received. Tracking code: <b>{code}</b>
          </p>
          <p style={{ color: "var(--muted)", fontSize: 13.5 }}>
            We usually reply within two business days; the price range is stated before the second meeting.
          </p>
          <div style={{ marginTop: 14 }}>
            <button type="button" className="btn btn-line" onClick={reset}>
              Submit another request
            </button>
          </div>
        </div>
        {ready && items.length > 0 ? <SavedEntries items={items} onRemove={remove} /> : null}
      </div>
    );
  }

  return (
    <div>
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
        <Field label="Project field">
          <select className="u-select" value={kind} onChange={(e) => setKind(e.target.value)}>
            {contact.kinds.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </Field>
        <Field label="Budget range">
          <select className="u-select" value={budget} onChange={(e) => setBudget(e.target.value)}>
            {contact.budgets.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </Field>
        <Field label="About the project" error={errors.message} required>
          <textarea
            className="u-textarea"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </Field>
        <button type="submit" className="btn btn-solid">
          Submit request
        </button>
        <p style={{ color: "var(--muted)", fontSize: 12.5 }}>
          This is a demo form; your request is stored in this browser only.
        </p>
      </form>
      {ready && items.length > 0 ? <SavedEntries items={items} onRemove={remove} /> : null}
    </div>
  );
}

function SavedEntries({
  items,
  onRemove,
}: {
  items: Array<{ id: string; code: string; createdAt: string; kind?: unknown; budget?: unknown }>;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="entries">
      <p className="entries-title">
        Requests saved in this browser — {items.length}
      </p>
      {items.map((e) => (
        <div key={e.id} className="entry">
          <span className="ecode">{e.code}</span>
          <span className="emeta">
            {typeof e.kind === "string" ? e.kind : ""}
            {typeof e.kind === "string" && typeof e.budget === "string" ? " · " : ""}
            {typeof e.budget === "string" ? e.budget : ""}
          </span>
          <span className="emeta" style={{ fontFamily: "var(--font-mono)", fontSize: 12 }}>
            {new Date(e.createdAt).toLocaleDateString("en-GB")}
          </span>
          <button type="button" className="eremove" onClick={() => onRemove(e.id)}>
            Remove
          </button>
        </div>
      ))}
    </div>
  );
}
