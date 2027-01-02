"use client";

/* Site-specific components for Zarrineh Jewelry (client island) — English tree. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Menu, X } from "lucide-react";
import { DemoFooter, Field, Lightbox, cn, type Photo } from "@/lib/ui";
import { makeCode, useDemoList } from "@/lib/demo";
import {
  brand,
  chipCats,
  contact,
  designForm,
  nav,
  products,
  rowOrder,
  tomanEn,
  type Cat,
  type Product,
} from "./content.en";

/* ---------- helpers ---------- */

function isMobilePhone(s: string): boolean {
  return /^09\d{9}$/.test(s.trim());
}

/* ---------- top bar ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const clean = pathname.replace(/\/+$/, "") || "/";

  const isActive = (href: string) => {
    const h = href.replace(/\/+$/, "");
    if (h === clean) return true;
    // Sub-pages: collections and the shop both count under "Collections"
    return (
      h === "/en/zarrineh/collections" &&
      (clean.startsWith("/en/zarrineh/collections/") || clean.startsWith("/en/zarrineh/shop"))
    );
  };

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/en/zarrineh/" className="brand">
          Zarrineh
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
              aria-current={isActive(n.href) ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {n.label}
            </Link>
          ))}
          <Link href="/en/zarrineh/contact/" className="nav-cta" onClick={() => setOpen(false)}>
            Request today's quote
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
          <p style={{ color: "var(--muted)", fontSize: 14, maxWidth: "42ch" }}>{brand.tagline}</p>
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
          <Link href="/en/zarrineh/contact/">Contact</Link>
        </div>
        <div>
          <p className="foot-title">Contact</p>
          <a href={`tel:${contact.phone.replace(/[^\d]/g, "")}`}>{contact.phone}</a>
          <a href={`mailto:${contact.email}`} dir="ltr" style={{ textAlign: "start" }}>
            {contact.email}
          </a>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 6 }}>{contact.hours}</p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- piece card ---------- */

function ProductCard({ p }: { p: Product }) {
  const body: ReactNode = (
    <>
      <span className="pcard-media">
        <img src={p.image} alt={p.alt} loading="lazy" width={900} height={675} />
      </span>
      <span className="pcard-body">
        <span className="pcard-name">{p.name}</span>
        <span className="pcard-spec">
          {p.weight} · {p.karat}
        </span>
        <span className="pcard-price">{tomanEn(p.price)}</span>
        <span className="pcard-cta">{p.href ? "Certified dossier" : "Ask by phone"}</span>
      </span>
    </>
  );
  return p.href ? (
    <Link href={p.href} className="pcard">
      {body}
    </Link>
  ) : (
    <div className="pcard">{body}</div>
  );
}

/* ---------- horizontal collection row (manual scroll) ---------- */

export function CollectionRow({ cat, items }: { cat: string; items: Product[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const nudge = (dir: number) => ref.current?.scrollBy({ left: dir * 300, behavior: "smooth" });

  return (
    <div className="crow-wrap">
      <div className="crow-head">
        <h2>{cat}</h2>
        <span className="crow-n">{items.length} pieces</span>
        <div className="crow-btns">
          <button type="button" onClick={() => nudge(300)} aria-label="Next pieces">
            <ChevronRight size={16} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => nudge(-300)} aria-label="Previous pieces">
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="crow" ref={ref}>
        {items.map((p) => (
          <ProductCard key={p.serial} p={p} />
        ))}
      </div>
    </div>
  );
}

export function HomeCollectionPreview() {
  const rings = products.filter((p) => p.cat === "Rings");
  const necklaces = products.filter((p) => p.cat === "Pendants");
  return (
    <div>
      <CollectionRow cat="Rings" items={rings} />
      <CollectionRow cat="Pendants" items={necklaces} />
      <div style={{ textAlign: "center", marginTop: 8 }}>
        <Link href="/en/zarrineh/collections/" className="btn btn-line">
          All collections
        </Link>
      </div>
    </div>
  );
}

/* ---------- collection filter with counter ---------- */

export function CollectionIndex() {
  const [cat, setCat] = useState<"All" | Cat>("All");
  const byCat = new Map<string, Product[]>();
  for (const c of rowOrder) byCat.set(c, products.filter((p) => p.cat === c));

  const countOf = (c: "All" | Cat) => (c === "All" ? products.length : (byCat.get(c)?.length ?? 0));
  const count = countOf(cat);
  const visibleRows = cat === "All" ? rowOrder : [cat];

  return (
    <div>
      <div className="chips" role="group" aria-label="Filter pieces by category">
        {chipCats.map((c) => (
          <button
            key={c}
            type="button"
            className="chip"
            aria-pressed={cat === c}
            onClick={() => setCat(c)}
          >
            {c}
            <span className="chip-n">{countOf(c)}</span>
          </button>
        ))}
      </div>

      <p className="zar-count" aria-live="polite">
        {count} pieces in “{cat}”
      </p>

      {count === 0 ? (
        <div className="zar-empty">
          <p>We have no ready pieces in “{cat}” yet.</p>
          <p className="muted">
            Bracelets are made only to your own design and only in the atelier; place a design
            order and we will start from the sketch.
          </p>
          <Link href="/en/zarrineh/atelier/" className="btn btn-line">
            Commission a design in the atelier
          </Link>
        </div>
      ) : (
        visibleRows.map((c) => <CollectionRow key={c} cat={c} items={byCat.get(c) ?? []} />)
      )}
    </div>
  );
}

/* ---------- product gallery (shared Lightbox) ---------- */

export function ProductGallery({ photos }: { photos: Photo[] }) {
  return (
    <div className="zar-gallery">
      <Lightbox photos={photos} />
      <p className="form-note" style={{ marginTop: 10 }}>
        Tap any image to enlarge it; in the enlarged view you can also move between images with
        the arrow keys.
      </p>
    </div>
  );
}

/* ---------- piece inquiry form (weight / karat / phone) ---------- */

export function ProductInquiry({ productName }: { productName: string }) {
  const [weight, setWeight] = useState("");
  const [karat, setKarat] = useState("18K");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const w = parseFloat(weight.trim().replace(/,/g, "."));
    if (!weight.trim()) errs.weight = "Tell us the approximate weight.";
    else if (Number.isNaN(w) || w < 0.5 || w > 500) errs.weight = "Weight must be between 0.5 and 500 grams.";
    if (!isMobilePhone(phone)) errs.phone = "The mobile number starts with 09 and has 11 digits.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setCode(makeCode("ZR", false));
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>
          Your inquiry for {productName} has been logged; a Zarrineh specialist will call you
          before the end of today.
        </p>
        <p className="ok-sub">
          Tracking code: <b dir="ltr">{code}</b>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="Approximate weight you have in mind (grams)" error={errors.weight} required>
        <input
          className="u-input"
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
          inputMode="decimal"
          placeholder="e.g. 4.8"
        />
      </Field>
      <Field label="Karat">
        <select className="u-select" value={karat} onChange={(e) => setKarat(e.target.value)}>
          <option>18K</option>
          <option>21K</option>
        </select>
      </Field>
      <Field label="Mobile number" error={errors.phone} required>
        <input
          className="u-input"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          inputMode="tel"
          placeholder="0912…"
          dir="ltr"
          style={{ textAlign: "end" }}
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        Submit inquiry
      </button>
      <p className="form-note">
        Our specialist will call you on this number and price the day's gold against your weight
        and karat. This form is for demonstration and no real call is made.
      </p>
    </form>
  );
}

/* ---------- design order form + my requests ---------- */

type DesignRequest = { id: string; code: string; createdAt: string; brief: string; budget: string; due: string };

export function DesignOrderForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [brief, setBrief] = useState("");
  const [budget, setBudget] = useState(designForm.budgets[1]);
  const [due, setDue] = useState(designForm.dues[0]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);
  const { items, add, remove, ready } = useDemoList("zar.designs");

  const requests: DesignRequest[] = items.map((it) => ({
    id: it.id,
    code: it.code,
    createdAt: it.createdAt,
    brief: String(it.brief ?? ""),
    budget: String(it.budget ?? ""),
    due: String(it.due ?? ""),
  }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Please write your full name.";
    if (!isMobilePhone(phone)) errs.phone = "The mobile number starts with 09 and has 11 digits.";
    if (brief.trim().length < 20) errs.brief = "Write a few sentences about the design; even a simple description is enough.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const entry = add({ brief: brief.trim(), budget, due, name: name.trim() });
    setCode(entry.code);
  };

  return (
    <div>
      {code ? (
        <div className="ok-note" role="status">
          <p>Your design request is in; once we have reviewed it we will book a sketch session with you.</p>
          <p className="ok-sub">
            Tracking code: <b dir="ltr">{code}</b>
          </p>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <Field label="Name" error={errors.name} required>
            <input className="u-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </Field>
          <Field label="Mobile number" error={errors.phone} required>
            <input
              className="u-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              inputMode="tel"
              placeholder="0912…"
              dir="ltr"
              style={{ textAlign: "end" }}
            />
          </Field>
          <Field label="Describe the design" error={errors.brief} required>
            <textarea
              className="u-textarea"
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="The design you have in mind; even a single sentence is a start."
            />
          </Field>
          <Field label="Approximate budget">
            <select className="u-select" value={budget} onChange={(e) => setBudget(e.target.value)}>
              {designForm.budgets.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </Field>
          <Field label="Preferred delivery">
            <select className="u-select" value={due} onChange={(e) => setDue(e.target.value)}>
              {designForm.dues.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </Field>
          <button type="submit" className="btn btn-solid">
            Place a design order
          </button>
          <p className="form-note">{designForm.note}</p>
        </form>
      )}

      <div className="my-list" aria-live="polite">
        <h3 style={{ marginBottom: 6 }}>My requests</h3>
        <p className="form-note" style={{ marginBottom: 4 }}>
          Saved only in this browser.
        </p>
        {!ready ? null : requests.length === 0 ? (
          <p className="my-empty">You have not placed any requests yet.</p>
        ) : (
          requests.map((r) => (
            <div key={r.id} className="my-item">
              <span className="my-code" dir="ltr">
                {r.code}
              </span>
              <span>
                {r.brief.length > 64 ? `${r.brief.slice(0, 64)}…` : r.brief}
                <br />
                <span className="my-date">
                  {new Date(r.createdAt).toLocaleDateString("en-GB")} · {r.budget} · delivery {r.due}
                </span>
              </span>
              <button
                type="button"
                className="my-del"
                onClick={() => remove(r.id)}
                aria-label={`Delete request ${r.code}`}
              >
                Delete
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ---------- today's quote inquiry form (contact) ---------- */

export function ContactInquiry() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [cat, setCat] = useState(contact.inquiryCats[0]);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Please write your full name.";
    if (!isMobilePhone(phone)) errs.phone = "The mobile number starts with 09 and has 11 digits.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setCode(makeCode("ZR", false));
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>Your request is in; a Zarrineh specialist will call during working hours.</p>
        <p className="ok-sub">
          Tracking code: <b dir="ltr">{code}</b>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="Name" error={errors.name} required>
        <input className="u-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </Field>
      <Field label="Mobile number" error={errors.phone} required>
        <input
          className="u-input"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          inputMode="tel"
          placeholder="0912…"
          dir="ltr"
          style={{ textAlign: "end" }}
        />
      </Field>
      <Field label="Category">
        <select className="u-select" value={cat} onChange={(e) => setCat(e.target.value)}>
          {contact.inquiryCats.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Field>
      <Field label="Short description (optional)">
        <textarea
          className="u-textarea"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="If you know the weight and karat of the piece, add it."
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        Send request
      </button>
      <p className="form-note">
        This form is for demonstration; no real reply is sent. For a faster answer, the workshop
        phone is answered during working hours.
      </p>
    </form>
  );
}
