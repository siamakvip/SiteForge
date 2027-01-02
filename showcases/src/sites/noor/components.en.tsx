"use client";

/* Site-specific components for Noor Atelier (client island) — English tree. */

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { DemoFooter, Field, isEmail, Lightbox, Reveal, useLocalStorage, cn } from "@/lib/ui";
import { makeCode } from "@/lib/demo";
import { brand, contact, hero, nav, projects, type ProjectRow } from "./content.en";

/* ---------- top bar ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/en/noor-atelier/" className="brand">
          Noor<b>.</b>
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
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)}>
              {n.label}
            </Link>
          ))}
          <Link href="/en/noor-atelier/contact/" className="nav-cta" onClick={() => setOpen(false)}>
            Start a project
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
          <p style={{ color: "var(--muted)", fontSize: 14 }}>{brand.tagline}</p>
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
        </div>
        <div>
          <p className="foot-title">Contact</p>
          <a href={`tel:${contact.phone.replace(/[^\d]/g, "")}`}>{contact.phone}</a>
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 6 }}>{contact.hours}</p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- project index with filter ---------- */

export function ProjectIndex() {
  const cats = ["All", "Residential", "Commercial", "Renovation"] as const;
  const [cat, setCat] = useState<(typeof cats)[number]>("All");
  const list = cat === "All" ? projects : projects.filter((p) => p.cat === cat);

  return (
    <div>
      <div className="chips" role="group" aria-label="Filter projects by category">
        {cats.map((c) => (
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
      <div aria-live="polite">
        {list.length === 0 ? (
          <p style={{ color: "var(--muted)" }}>No projects in this category yet.</p>
        ) : (
          list.map((p, i) => (
            <Reveal key={p.num} delay={i * 40}>
              <ProjectRowLink p={p} />
            </Reveal>
          ))
        )}
      </div>
    </div>
  );
}

function ProjectRowLink({ p }: { p: ProjectRow }) {
  const inner = (
    <>
      <span className="num">{p.num}</span>
      <img className="prow-thumb" src={p.thumb} alt={p.name} loading="lazy" width={96} height={64} />
      <span>
        <span className="prow-name">{p.name}</span>
        <br />
        <span className="prow-cat">{p.cat} — {p.summary}</span>
      </span>
      <span className="prow-year">{p.year}</span>
      <span className="prow-link">{p.href ? "Read the story" : "In progress"}</span>
    </>
  );
  return p.href ? (
    <Link href={p.href} className="prow">
      {inner}
    </Link>
  ) : (
    <div className="prow">{inner}</div>
  );
}

/* ---------- project detail ---------- */

export type ProjectDetailData = {
  num: string;
  name: string;
  summary: string;
  story: string[];
  lesson: string;
  specs: Array<[string, string]>;
  gallery: Array<{ src: string; alt: string; caption?: string }>;
};

export function ProjectDetail({ p }: { p: ProjectDetailData }) {
  return (
    <article>
      <div className="u-container detail-head">
        <span className="num">{p.num}</span>
        <div>
          <h1>{p.name}</h1>
          <p className="lead">{p.summary}</p>
        </div>
      </div>

      <section className="u-container" style={{ borderTop: "none" }}>
        <div className="story">
          <div>
            {p.story.map((s, i) => (
              <p key={i}>{s}</p>
            ))}
            <p className="lesson">{p.lesson}</p>
          </div>
          <div>
            <table className="spec-table">
              <tbody>
                {p.specs.map(([k, v]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="u-container">
        <h2>Gallery</h2>
        <p style={{ color: "var(--muted)", margin: "8px 0 22px" }}>
          Click any image to enlarge it.
        </p>
        <Lightbox photos={p.gallery} />
      </section>

      <section className="u-container">
        <p style={{ marginBottom: 18 }}>
          Browse the other projects too, or let&apos;s talk about your own house.
        </p>
        <Link href="/en/noor-atelier/projects/" className="btn btn-line">
          Project index
        </Link>
        <Link href="/en/noor-atelier/contact/" className="btn btn-solid" style={{ marginInlineStart: 12 }}>
          Start a project
        </Link>
      </section>
    </article>
  );
}

/* ---------- contact form ---------- */

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [kind, setKind] = useState(contact.form.kinds[0]);
  const [budget, setBudget] = useState(contact.form.budgets[3]);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);
  const [, setRequests] = useLocalStorage<Array<{ code: string }>>("noor.requests", []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Please write your full name.";
    if (!isEmail(email)) errs.email = "That email address doesn't look valid.";
    if (message.trim().length < 15) errs.message = "Write a few more sentences so we can answer properly.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("NOH-2025", false);
    setRequests([{ code: c }]);
    setCode(c);
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>
          Your request has been received. Tracking code: <b>{code}</b>
        </p>
        <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 6 }}>
          We usually reply within two business days. If you are in a hurry, a phone call is faster.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="Name" error={errors.name} required>
        <input className="u-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </Field>
      <Field label="Email" error={errors.email} required>
        <input className="u-input" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </Field>
      <Field label="Project type">
        <select className="u-select" value={kind} onChange={(e) => setKind(e.target.value)}>
          {contact.form.kinds.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </Field>
      <Field label="Approximate budget">
        <select className="u-select" value={budget} onChange={(e) => setBudget(e.target.value)}>
          {contact.form.budgets.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
      </Field>
      <Field label="About your space and what you need" error={errors.message} required>
        <textarea className="u-textarea" value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      <button type="submit" className="btn btn-solid">
        Send request
      </button>
      <p style={{ color: "var(--muted)", fontSize: 12.5 }}>
        This form is a demo; no real message is sent.
      </p>
    </form>
  );
}

/* ---------- home hero ---------- */

export function Hero() {
  return (
    <div className="u-container hero">
      <div className="hero-copy">
        <span className="num">{hero.num}</span>
        <h1>
          {hero.title[0]}
          <br />
          {hero.title[1]}
        </h1>
        <p className="lead">{hero.lead}</p>
        <div className="hero-meta">
          {hero.meta.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 30, flexWrap: "wrap" }}>
          <Link href="/en/noor-atelier/projects/" className="btn btn-solid">
            View projects
          </Link>
          <Link href="/en/noor-atelier/contact/" className="btn btn-line">
            Start a project
          </Link>
        </div>
      </div>
      <figure className="hero-figure">
        <img src={hero.image.src} alt={hero.image.alt} width={1344} height={768} />
        <figcaption>{hero.caption}</figcaption>
      </figure>
    </div>
  );
}
