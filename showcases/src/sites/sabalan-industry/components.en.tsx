"use client";

/* Site-specific components for Sabalan Industry (client island) — English tree. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { Menu, X, ArrowUp, ArrowDown, Trash2 } from "lucide-react";
import { DemoFooter, Field, isEmail, cn } from "@/lib/ui";
import { makeCode, useDemoList } from "@/lib/demo";
import {
  brand,
  nav,
  hero,
  machines,
  machineCats,
  machineIndustries,
  machineBuckets,
  isoStations,
  isoFigureCaption,
  lines,
  contact,
  type Machine,
} from "./content.en";

/* ---------- top bar ---------- */

function normPath(p: string): string {
  return p.replace(/\/+$/, "") || "/";
}

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const current = pathname ? normPath(pathname) : "/";
  const isActive = (href: string) => {
    const h = normPath(href);
    return current === h || (h !== "/en/sabalan-industry" && current.startsWith(h + "/"));
  };

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/en/sabalan-industry/" className="brand">
          <span className="brand-name">{brand.name}</span>
          <span className="brand-sub">Packaging & conveyor machinery</span>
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
          <Link href="/en/sabalan-industry/contact/" className="nav-cta" onClick={() => setOpen(false)}>
            Technical inquiry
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
          <p className="foot-sub">{brand.tagline}</p>
          <p className="foot-sub" style={{ marginTop: 8 }}>
            Build, install, train and service — all inside our own factory.
          </p>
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
          <a href="tel:+984533624400">{contact.phone}</a>
          <a href={`mailto:${contact.email}`} className="mono">
            {contact.email}
          </a>
          <p className="foot-sub" style={{ marginTop: 6 }}>
            {contact.hours}
          </p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- machine index / products filter ---------- */

function MachineRow({ m }: { m: Machine }) {
  const inner = (
    <>
      <span className="mrow-code">{m.code}</span>
      <span>
        <span className="mrow-name">{m.name}</span>
        <br />
        <span className="mrow-cat">{m.cat} — {m.industry}</span>
      </span>
      <span className="mrow-cap">Capacity: {m.capLabel}</span>
      <span className="mrow-cat">{m.capBucket === "High" ? "High capacity" : m.capBucket === "Medium" ? "Mid capacity" : "Low capacity"}</span>
      <span className="mrow-link">{m.href ? "Spec sheet" : "Inquire"}</span>
    </>
  );
  return m.href ? (
    <Link href={m.href} className="mrow">
      {inner}
    </Link>
  ) : (
    <Link href="/en/sabalan-industry/contact/" className="mrow">
      {inner}
    </Link>
  );
}

export function MachineIndex({ withFilters = false }: { withFilters?: boolean }) {
  const [cat, setCat] = useState<string>("All categories");
  const [industry, setIndustry] = useState<string>("All industries");
  const [bucket, setBucket] = useState<string>("All capacities");

  const list = machines.filter(
    (m) =>
      (cat === "All categories" || m.cat === cat) &&
      (industry === "All industries" || m.industry === industry) &&
      (bucket === "All capacities" || m.capBucket === bucket),
  );

  return (
    <div>
      {withFilters ? (
        <div className="filters">
          <div className="filter-row">
            <span className="filter-label">Machine category</span>
            <div className="chips" role="group" aria-label="Filter by machine category">
              {machineCats.map((c) => (
                <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-row">
            <span className="filter-label">Industry</span>
            <div className="chips" role="group" aria-label="Filter by industry">
              {machineIndustries.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="chip"
                  aria-pressed={industry === s}
                  onClick={() => setIndustry(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-row">
            <span className="filter-label">Capacity</span>
            <select
              className="filter-select"
              value={bucket}
              aria-label="Filter by capacity"
              onChange={(e) => setBucket(e.target.value)}
            >
              {machineBuckets.map((b) => (
                <option key={b} value={b}>
                  {b === "All capacities" ? b : b === "Low" ? "Low capacity" : b === "Medium" ? "Mid capacity" : "High capacity"}
                </option>
              ))}
            </select>
            <span className="filter-count" aria-live="polite">
              {list.length} of {machines.length} machines
            </span>
          </div>
        </div>
      ) : null}

      <div aria-live="polite">
        {list.length === 0 ? (
          <div className="empty-state">
            <p>No machine matches this combination. Loosen the filters, or send an inquiry for a custom line.</p>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setCat("All categories");
                setIndustry("All industries");
                setBucket("All capacities");
              }}
            >
              Reset all filters
            </button>
          </div>
        ) : (
          list.map((m) => <MachineRow key={m.code} m={m} />)
        )}
      </div>
    </div>
  );
}

/* ---------- hero ---------- */

export function Hero() {
  return (
    <div className="u-container hero-in">
      <div className="hero-copy">
        <p className="hero-kicker">Packaging and conveyor machinery manufacturer — since 1999</p>
        <h1>
          {hero.title[0]}
          <br />
          {hero.title[1]}
        </h1>
        <p className="lead" style={{ marginTop: 18 }}>
          {hero.lead}
        </p>
        <div className="hero-meta">
          {hero.meta.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
        <div className="hero-actions">
          <Link href="/en/sabalan-industry/products/" className="btn btn-acc">
            Browse the machinery
          </Link>
          <Link href="/en/sabalan-industry/contact/" className="btn btn-ghost">
            Technical inquiry
          </Link>
        </div>
        <p className="hero-strip">
          Current series codes: <span className="mono">{hero.modelStrip}</span>
        </p>
      </div>
      <figure className="hero-fig">
        <img src={hero.image.src} alt={hero.image.alt} width={1344} height={768} />
        <figcaption>
          <span>{hero.caption}</span>
          <span className="mono">SB / EST. 1999</span>
        </figcaption>
      </figure>
    </div>
  );
}

/* ---------- isometric packaging line ---------- */

/* Stage coordinates: viewBox 1000x560, isometric axis 2:1 */
const ISO_A = [0.894, 0.447] as const;
const ISO_B = [0.894, -0.447] as const;

const isoCells = Array.from({ length: 16 }, (_, i) => {
  const t = (i + 1) * 33;
  const x = 110 + ISO_A[0] * t;
  const y = 180 + ISO_A[1] * t;
  return `M${x.toFixed(1)},${y.toFixed(1)} L${(x - 98.3).toFixed(1)},${(y + 49.2).toFixed(1)}`;
}).join(" ");

const isoLegs = [40, 180, 320, 460, 545]
  .map((t) => {
    const x = 12 + ISO_A[0] * t;
    const y = 229 + ISO_A[1] * t;
    return `M${x.toFixed(1)},${(y + 14).toFixed(1)} L${x.toFixed(1)},${(y + 52).toFixed(1)} M${(x - 14).toFixed(1)},${(y + 56).toFixed(1)} L${(x + 14).toFixed(1)},${(y + 56).toFixed(1)}`;
  })
  .join(" ");

function IsoStationShape({ id }: { id: string }) {
  switch (id) {
    case "hopper":
      return (
        <>
          <path className="ln" d="M120,96 L120,470 M260,96 L260,470" />
          <path className="ln" d="M106,470 L134,470 M246,470 L274,470" />
          <ellipse className="fc" cx="190" cy="210" rx="26" ry="13" />
          <path className="ln" d="M190,39 L212,52 L190,65 L168,52 Z" />
          <path className="fc" d="M190,56 L260,96 L190,136 L120,96 Z" />
          <path className="ln" d="M190,56 L190,153 M120,96 L164,168 M260,96 L216,168 M190,136 L190,183" />
          <path className="fc" d="M190,153 L216,168 L190,183 L164,168 Z" />
          <path className="ln" d="M164,168 L164,206 M216,168 L216,206" />
        </>
      );
    case "conveyor":
      return (
        <>
          <path className="fc" d="M12,229 L513,480 L513,494 L12,243 Z" />
          <path className="ln" d="M110,194 L611,444 M611,430 L611,444 M12,229 L12,243" />
          <path className="fc" d="M110,180 L611,430 L513,480 L12,229 Z" />
          <path className="ln" d={isoCells} />
          <path className="ln" d={isoLegs} />
        </>
      );
    case "seal":
      return (
        <>
          <path className="ln" d="M405,258 L405,328 M307,307 L307,377" />
          <path className="ln" d="M405,258 L307,307" />
          <ellipse className="fc" cx="392" cy="244" rx="28" ry="10" />
          <ellipse className="fc" cx="352" cy="264" rx="28" ry="10" />
          <path className="ln" d="M392,244 L352,264" />
          <path className="ln" d="M392,254 L392,264 M352,274 L352,284" />
        </>
      );
    case "cut":
      return (
        <>
          <path className="fc" d="M655,368 L710,395 L655,422 L600,395 Z" />
          <path className="ln" d="M600,395 L600,465 M655,422 L655,492 M710,395 L710,465" />
          <path className="ln" d="M600,465 L655,492 L710,465" />
          <circle className="ln" cx="628" cy="443" r="24" />
          <circle className="ln" cx="628" cy="443" r="7" />
          <path className="ln" d="M604,433 A24,24 0 0 1 652,433" />
        </>
      );
    case "panel":
      return (
        <>
          <path className="fc" d="M830,374 L882,400 L830,426 L778,400 Z" />
          <path className="ln" d="M778,400 L778,510 M830,426 L830,536 M882,400 L882,510" />
          <path className="ln" d="M778,510 L830,536 L882,510" />
          <path className="ln" d="M805,413 L805,523" />
          <path className="ln" d="M850,440 L872,451 M850,456 L872,467" />
        </>
      );
    default:
      return null;
  }
}

export function IsoLine() {
  const [active, setActive] = useState<string | null>(null);

  return (
    <figure>
      <div className="iso-wrap">
        <div className="iso-stage">
          <svg
            className="iso-svg"
            viewBox="0 0 1000 560"
            role="img"
            aria-label="Isometric schematic of a packaging line: feed hopper, chain pockets, heat sealing station, centrifugal cutting and the control panel"
          >
            {/* hall floor */}
            <g className="base" opacity="0.5">
              <path d="M700,470 L843,541 M640,505 L748,559 M60,500 L167,452 M120,520 L227,472 M880,440 L960,480" />
            </g>
            {isoStations.map((st) => (
              <g
                key={st.id}
                className="iso-st"
                data-on={active === st.id ? "true" : "false"}
                onMouseEnter={() => setActive(st.id)}
                onMouseLeave={() => setActive((a) => (a === st.id ? null : a))}
              >
                <IsoStationShape id={st.id} />
              </g>
            ))}
          </svg>
          {isoStations.map((st) => (
            <button
              key={st.id}
              type="button"
              className={cn("iso-hot", active === st.id && "on")}
              style={{ "--hx": String(st.x), "--hy": String(st.y) } as CSSProperties}
              aria-label={`${st.title}: ${st.text}`}
              onMouseEnter={() => setActive(st.id)}
              onMouseLeave={() => setActive((a) => (a === st.id ? null : a))}
              onFocus={() => setActive(st.id)}
              onBlur={() => setActive((a) => (a === st.id ? null : a))}
            >
              <span className="iso-tip" aria-hidden="true">
                <b>{st.title}</b>
                <span>{st.text}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <figcaption style={{ color: "var(--muted)", fontSize: 13, marginTop: 10 }}>
        {isoFigureCaption}
      </figcaption>
    </figure>
  );
}

/* ---------- sortable capacity table ---------- */

type SortKey = "name" | "client" | "cap" | "year";
type SortState = { key: SortKey; dir: 1 | -1 } | null;

export function CapacityTable() {
  const [sort, setSort] = useState<SortState>(null);

  const rows = [...lines].sort((a, b) => {
    if (!sort) return 0;
    const va = a[sort.key];
    const vb = b[sort.key];
    if (typeof va === "number" && typeof vb === "number") return (va - vb) * sort.dir;
    return String(va).localeCompare(String(vb), "en") * sort.dir;
  });

  const toggle = (key: SortKey) => {
    setSort((s) =>
      s && s.key === key ? { key, dir: (s.dir * -1) as 1 | -1 } : { key, dir: key === "year" ? -1 : 1 },
    );
  };

  const cols: Array<{ key: SortKey | "unit"; label: string; sortable?: boolean }> = [
    { key: "name", label: "Line", sortable: true },
    { key: "client", label: "Client", sortable: true },
    { key: "cap", label: "Capacity value", sortable: true },
    { key: "unit", label: "Unit" },
    { key: "year", label: "Year", sortable: true },
  ];

  return (
    <div style={{ overflowX: "auto" }}>
      <table className="cap-table">
        <thead>
          <tr>
            {cols.map((c) => {
              const isSorted = c.sortable && sort?.key === c.key;
              return (
                <th
                  key={c.key}
                  aria-sort={isSorted ? (sort?.dir === 1 ? "ascending" : "descending") : undefined}
                >
                  {c.sortable ? (
                    <button type="button" onClick={() => toggle(c.key as SortKey)}>
                      {c.label}
                      {isSorted ? (
                        sort?.dir === 1 ? (
                          <ArrowUp size={13} aria-hidden="true" />
                        ) : (
                          <ArrowDown size={13} aria-hidden="true" />
                        )
                      ) : null}
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <td>{r.name}</td>
              <td style={{ color: "var(--muted)" }}>{r.client}</td>
              <td className="num">{r.cap}</td>
              <td>{r.unit}</td>
              <td>{r.year}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p style={{ color: "var(--muted)", fontSize: 12.5, marginTop: 8 }}>
        Click the column headers to sort. Read each numeric capacity together with that row's unit.
      </p>
    </div>
  );
}

/* ---------- machine spec sheet ---------- */

export type SheetData = {
  code: string;
  name: string;
  img: string;
  imgAlt: string;
  summary: string;
  intro: string[];
  specs: Array<[string, string]>;
  consumablesHead: string[];
  consumables: Array<[string, string, string]>;
  warranty: string;
};

export function MachineSheet({ d }: { d: SheetData }) {
  return (
    <article>
      <div className="u-container sheet-head">
        <span className="plate">{d.code}</span>
        <h1>{d.name}</h1>
      </div>
      <div className="u-container sec" style={{ borderTop: "none" }}>
        <p className="lead">{d.summary}</p>
        <div className="sheet-grid" style={{ marginTop: 28 }}>
          <div>
            {d.intro.map((p, i) => (
              <p key={i} style={{ marginBottom: 14 }}>
                {p}
              </p>
            ))}
            <h3 style={{ marginTop: 26, marginBottom: 12 }}>Consumable parts and replacement intervals</h3>
            <table className="spec-table">
              <thead>
                <tr>
                  {d.consumablesHead.map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {d.consumables.map(([p, t, c]) => (
                  <tr key={c}>
                    <td>{p}</td>
                    <td>{t}</td>
                    <td>
                      <span className="mono">{c}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="warn" style={{ marginTop: 22 }}>
              <b>Warranty and terms</b>
              {d.warranty}
            </div>
          </div>
          <div>
            <figure className="sheet-img">
              <img src={d.img} alt={d.imgAlt} width={900} height={675} loading="lazy" />
              <figcaption>Current-series photo in the assembly hall — code <span className="mono">{d.code}</span></figcaption>
            </figure>
            <table className="spec-table">
              <tbody>
                {d.specs.map(([k, v]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ---------- inquiry form ---------- */

type QuoteEntry = {
  id: string;
  code: string;
  createdAt: string;
  name: string;
  product: string;
  capacity: string;
  area: string;
  reach: string;
};

/* Accept Persian or Arabic-Indic digits pasted into the contact field,
 * normalized to ASCII without any non-ASCII literals in this source file. */
function toAsciiDigits(s: string): string {
  return s
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

function QuoteList() {
  const { items, remove, ready } = useDemoList("sab.quotes");
  if (!ready || items.length === 0) return null;
  const quotes = items as QuoteEntry[];
  return (
    <div className="q-list">
      <p className="foot-title" style={{ marginBottom: 4 }}>
        Inquiries saved in this browser
      </p>
      {quotes.map((q) => (
        <div key={q.id} className="q-row">
          <span className="q-code">{q.code}</span>
          <span>
            {q.product}
            <br />
            <span className="q-meta">
              {q.name} — {q.capacity} — {q.area} m² hall
            </span>
          </span>
          <span className="q-meta">
            {new Date(q.createdAt).toLocaleDateString("en-GB")}
          </span>
          <button type="button" className="q-del" aria-label={`Delete inquiry ${q.code}`} onClick={() => remove(q.id)}>
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function QuoteForm() {
  const [name, setName] = useState("");
  const [reach, setReach] = useState("");
  const [product, setProduct] = useState(contact.products[0]);
  const [capacity, setCapacity] = useState(contact.capacities[0]);
  const [area, setArea] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);
  const { add } = useDemoList("sab.quotes");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Write your name or company name.";
    const asciiReach = toAsciiDigits(reach);
    const digits = asciiReach.replace(/\D/g, "");
    if (!isEmail(asciiReach) && digits.length < 8) errs.reach = "Enter a valid phone number or email.";
    const areaNum = Number(area);
    if (!area || Number.isNaN(areaNum) || areaNum < 20) errs.area = "Enter the hall area as a number (at least 20).";
    if (note.trim().length < 15) errs.note = "A few sentences about your product and line rhythm help us quote more precisely.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const entry = add({
      name: name.trim(),
      product,
      capacity,
      area: area.trim(),
      reach: reach.trim(),
      code: makeCode("SB", false),
    });
    setCode(entry.code);
  };

  if (code) {
    return (
      <div>
        <div className="warn" role="status">
          <b>Inquiry received</b>
          Tracking code: <span className="q-code">{code}</span>
          <br />
          <span style={{ fontSize: 13.5 }}>
            A technical sales engineer usually replies within two business days. If a line is standing still, the factory phone is faster.
          </span>
        </div>
        <QuoteList />
        <button
          type="button"
          className="btn btn-ghost"
          style={{ marginTop: 18 }}
          onClick={() => {
            setCode(null);
            setNote("");
          }}
        >
          Log another inquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="Name and company" error={errors.name} required>
        <input
          className="u-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="organization"
        />
      </Field>
      <Field label="Contact — phone or email" error={errors.reach} required>
        <input
          className="u-input"
          value={reach}
          onChange={(e) => setReach(e.target.value)}
          autoComplete="email"
          inputMode="email"
        />
      </Field>
      <Field label="Machine you need">
        <select className="u-select" value={product} onChange={(e) => setProduct(e.target.value)}>
          {contact.products.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </Field>
      <Field label="Capacity you need">
        <select className="u-select" value={capacity} onChange={(e) => setCapacity(e.target.value)}>
          {contact.capacities.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Field>
      <Field label="Hall area (m²)" error={errors.area} required>
        <input
          className="u-input"
          type="number"
          min={20}
          inputMode="numeric"
          value={area}
          onChange={(e) => setArea(e.target.value)}
        />
      </Field>
      <Field label="Technical notes — product, current packaging, line rhythm" error={errors.note} required>
        <textarea className="u-textarea" value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <button type="submit" className="btn btn-acc">
        Send inquiry
      </button>
      <p className="form-note">
        This form is a demo and sends no real reply; the tracking code is stored in this browser.
      </p>
      <QuoteList />
    </form>
  );
}
