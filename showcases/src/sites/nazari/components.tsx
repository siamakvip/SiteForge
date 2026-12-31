"use client";

/* Site-specific components for Nazari (client island). */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { DemoFooter, Field, isEmail, Lightbox, cn, type Photo } from "@/lib/ui";
import { makeCode, useDemoList } from "@/lib/demo";
import {
  brand,
  contactInfo,
  nav,
  printSizes,
  prints,
  type MasonryPhoto,
  type PhotoData,
  type SeriesDetailData,
  type SeriesItem,
} from "./content";

/* ---------- top bar ---------- */

function norm(p: string): string {
  return p.replace(/\/+$/, "") || "/";
}

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (href: string) => {
    const p = norm(pathname ?? "/nazari");
    const h = norm(href);
    return p === h || p.startsWith(`${h}/`);
  };

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/nazari/" className="brand">
          {brand.name}
        </Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-controls="naz-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
        <nav id="naz-menu" className={cn("nav-links", open && "open")} aria-label="Main">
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
        </nav>
      </div>
    </header>
  );
}

/* ---------- footer ---------- */

export function SiteFooter() {
  return (
    <footer className="foot">
      <div className="u-container foot-grid">
        <div>
          <p className="foot-brand">{brand.name}</p>
          <p className="foot-tag">
            {brand.tagline}. Studio of {brand.fullName}, {brand.city}.
          </p>
          <div className="foot-demo">
            <DemoFooter siteName="Nazari" />
          </div>
        </div>
        <div className="foot-col">
          <p className="foot-title">Site</p>
          <Link href="/nazari/">Home</Link>
          {nav.map((n) => (
            <Link key={n.href} href={n.href}>
              {n.label}
            </Link>
          ))}
        </div>
        <div className="foot-col">
          <p className="foot-title">Studio</p>
          <a href={`mailto:${contactInfo.email}`}>{contactInfo.email}</a>
          <p>{contactInfo.city}</p>
          <p>{contactInfo.hours}</p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- alternating series rows (hover: image scales, transform only) ---------- */

export function SeriesRow({ s, flip = false }: { s: SeriesItem; flip?: boolean }) {
  if (!s.href || !s.cover) return null;
  return (
    <Link href={s.href} className={cn("srow", flip && "srow-flip")}>
      <figure className="sr-media">
        <img src={s.cover.src} alt={s.cover.alt} loading="lazy" width={1152} height={864} />
      </figure>
      <div>
        <p className="sr-year">{s.year}</p>
        <h2 className="sr-title">{s.title}</h2>
        <p className="sr-note">{s.note}</p>
        <p className="sr-cta">View series</p>
      </div>
    </Link>
  );
}

/* ---------- archive masonry ---------- */

export function ArchiveMasonry({ photos }: { photos: MasonryPhoto[] }) {
  return (
    <div className="masonry">
      {photos.map((p) => (
        <figure key={p.src} className={cn("m-item", `m-${p.shape}`)}>
          <img src={p.src} alt={p.alt} loading="lazy" width={1152} height={864} />
          <figcaption>
            <span>{p.title}</span>
            <span>{p.cam}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/* ---------- series detail with shared lightbox ---------- */

export function SeriesDetail({ d }: { d: SeriesDetailData }) {
  const lbPhotos: Photo[] = d.photos.map((p: PhotoData) => ({
    src: p.src,
    alt: p.alt,
    caption: `${p.title} — ${p.cam}`,
  }));

  return (
    <article>
      <header className="u-container detail-head">
        <p className="sr-year">{d.year}</p>
        <h1>{d.title}</h1>
        <p className="lead" style={{ marginTop: 16 }}>
          {d.lead}
        </p>
      </header>

      <div className="u-container detail-body">
        <div>
          {d.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <dl className="spec">
          {d.specs.map(([k, v]) => (
            <div key={k} className="spec-row">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section className="u-container detail-gallery" aria-label={`${d.title} plates`}>
        <h2>Plates</h2>
        <p className="gal-hint">
          Select a photograph to view it larger; arrow keys move between frames, Escape closes.
        </p>
        <Lightbox photos={lbPhotos} />
      </section>
    </article>
  );
}

/* ---------- prints inquiry form (demo flow) ---------- */

export function PrintsForm() {
  const [title, setTitle] = useState("");
  const [size, setSize] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedCode, setSavedCode] = useState<string | null>(null);
  const { add, items } = useDemoList("naz.prints");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!title) errs.title = "Choose a photograph.";
    if (!size) errs.size = "Choose a size.";
    if (!isEmail(email)) errs.email = "Enter a valid email address.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const entry = add({ code: makeCode("NZ", false), title, size, email });
    setSavedCode(entry.code);
  };

  if (savedCode) {
    return (
      <div className="ok-note" role="status">
        <p>
          Inquiry recorded. Reference <b>{savedCode}</b>.
        </p>
        <p className="fine">
          This is a demonstration site; nothing was sent. The inquiry is stored in this browser only
          ({items.length} saved). To reach the studio, write to{" "}
          <a href={`mailto:${contactInfo.email}`}>{contactInfo.email}</a>.
        </p>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <Field label="Photograph" error={errors.title} required>
        <select className="u-select" value={title} onChange={(e) => setTitle(e.target.value)}>
          <option value="">Choose a photograph</option>
          {prints.map((p) => (
            <option key={p.title} value={p.title}>
              {p.title}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Size" error={errors.size} required>
        <select className="u-select" value={size} onChange={(e) => setSize(e.target.value)}>
          <option value="">Choose a size</option>
          {printSizes.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Email" error={errors.email} required>
        <input
          className="u-input"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        Send inquiry
      </button>
      <p className="fine">
        This form is a demonstration; no email is sent and no order is placed.
      </p>
    </form>
  );
}

/* ---------- newsletter (demo flow, inline validation) ---------- */

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);
  const [done, setDone] = useState(false);
  const { add } = useDemoList("naz.newsletter");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    setError(undefined);
    add({ email });
    setDone(true);
  };

  if (done) {
    return (
      <div className="ok-note" role="status">
        <p>Noted. You are on the list for notes about new series and editions.</p>
        <p className="fine">
          This is a demonstration site; the address is stored in this browser only and nothing is sent.
        </p>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <Field label="Email" error={error} required>
        <input
          className="u-input"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        Sign up
      </button>
      <p className="fine">{contactInfo.newsletterLead}</p>
    </form>
  );
}
