"use client";

/* Site-specific components for Arian Motors (client island) — English tree.
 * Spec-sheet style: technical tables, mono numerals, checkpoint status dots. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { DemoFooter, Field, Lightbox, Modal, Reveal, cn } from "@/lib/ui";
import { makeCode, useDemoList } from "@/lib/demo";
import {
  brand,
  cars,
  contact,
  driveSlots,
  hero,
  kmRanges,
  nav,
  priceRanges,
  sortOptions,
  tradeNote,
  tradeYears,
  estimateTrade,
  tomanEn,
  type Car,
  type CarDetail as CarDetailData,
  type SortId,
  type TradeResult,
} from "./content.en";

/* ---------- helpers ---------- */

function todayISO(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

function enDate(iso: string): string {
  try {
    return new Date(iso + "T00:00:00").toLocaleDateString("en-GB");
  } catch {
    return iso;
  }
}

/* ---------- top bar ---------- */

const norm = (p: string) => (p.replace(/\/+$/, "") || "/");

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const active = (href: string) => norm(pathname ?? "") === norm(href);

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/en/arian-motors/" className="brand">
          <span className="mark" aria-hidden="true" />
          Arian Motors
          <small>Used &amp; imported cars</small>
        </Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-label="Toggle the menu"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
        <nav className={cn("nav-links", open && "open")} aria-label="Main menu">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(n.href) ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {n.label}
            </Link>
          ))}
          <Link href="/en/arian-motors/contact/" className="nav-cta" onClick={() => setOpen(false)}>
            Book a test drive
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
          <p className="foot-note">{brand.tagline}</p>
          <p className="foot-addr">{contact.address}</p>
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
          <p className="foot-title">Services</p>
          <Link href="/en/arian-motors/khadamat/">Inspection and insurance</Link>
          <Link href="/en/arian-motors/khadamat/">Custom import</Link>
          <Link href="/en/arian-motors/trade/">Trade-in and appraisal</Link>
          <Link href="/en/arian-motors/contact/">Book a test drive</Link>
        </div>
        <div>
          <p className="foot-title">Contact</p>
          <a href={`tel:${contact.phone.replace(/[^\d]/g, "")}`} dir="ltr" style={{ textAlign: "start" }}>
            {contact.phone}
          </a>
          <a href="mailto:sales@arian-motors.ir" dir="ltr" style={{ textAlign: "start" }}>
            {contact.email}
          </a>
          <p className="foot-addr">{contact.hours}</p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- home hero ---------- */

export function HomeHero() {
  return (
    <div className="u-container hero">
      <div className="hero-copy">
        <p className="eyebrow">{hero.label}</p>
        <h1>{hero.title}</h1>
        <p className="lead">{hero.lead}</p>
        <div className="hero-stats">
          {hero.stats.map((s) => (
            <div className="stat" key={s.label}>
              <b>{s.value}</b>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
        <div className="hero-actions">
          <Link className="btn btn-solid" href="/en/arian-motors/inventory/">
            Browse the inventory
          </Link>
          <Link className="btn btn-line" href="/en/arian-motors/contact/">
            Book a test drive
          </Link>
        </div>
      </div>
      <figure className="hero-figure">
        <img src={hero.image.src} alt={hero.image.alt} width={1344} height={768} />
        <figcaption>
          <span>{hero.image.caption}</span>
          <span>180-point report attached</span>
        </figcaption>
      </figure>
    </div>
  );
}

/* ---------- car row ---------- */

function CarThumb({ car }: { car: Car }) {
  const img = (
    <img
      src={car.image}
      alt={car.imageAlt}
      loading="lazy"
      width={900}
      height={514}
      style={{ display: "block" }}
    />
  );
  return car.href ? <Link href={car.href} className="car-thumb">{img}</Link> : <div className="car-thumb">{img}</div>;
}

export function CarRow({
  car,
  showCompare = false,
  selected = false,
  onToggle,
  disableToggle = false,
}: {
  car: Car;
  showCompare?: boolean;
  selected?: boolean;
  onToggle?: (id: string) => void;
  disableToggle?: boolean;
}) {
  return (
    <div className="car-row">
      <CarThumb car={car} />
      <div>
        <div className="car-name">
          {car.href ? <Link href={car.href}>{car.name}</Link> : <span>{car.name}</span>}
          {car.status !== "Available" ? <span className="badge">{car.status}</span> : null}
        </div>
        <p className="car-blurb">
          {car.segment} — {car.blurb}
        </p>
        <div className="chips">
          <span className="chip">
            Year <span className="mono">{car.year}</span>
          </span>
          <span className="chip">
            Mileage <span className="mono">{car.km.toLocaleString("en-US")} km</span>
          </span>
          <span className="chip">{car.fuel}</span>
          <span className="chip">{car.gearbox}</span>
          <span className="chip">
            <span className="dot" style={{ background: car.colorHex }} aria-hidden="true" />
            {car.color}
          </span>
        </div>
      </div>
      <div className="car-price">
        <b>{tomanEn(car.price)}</b>
        <span>Listed price</span>
      </div>
      {showCompare && onToggle ? (
        <label className="car-cmp">
          <input
            type="checkbox"
            checked={selected}
            disabled={disableToggle && !selected}
            onChange={() => onToggle(car.id)}
          />
          Compare
        </label>
      ) : null}
    </div>
  );
}

/* ---------- compare ---------- */

function compareRows(c: Car): Array<[string, string]> {
  return [
    ["Model year", String(c.year)],
    ["Mileage", c.km.toLocaleString("en-US") + " km"],
    ["Listed price", tomanEn(c.price)],
    ["Fuel", c.fuel],
    ["Gearbox", c.gearbox],
    ["Colour", c.color],
    ["Engine", c.engine],
    ["Combined consumption", c.consumption],
  ];
}

function CompareTable({ a, b }: { a: Car; b: Car }) {
  const rowsA = compareRows(a);
  const rowsB = compareRows(b);
  return (
    <table className="cmp-table">
      <thead>
        <tr>
          <th scope="col">Specification</th>
          <th scope="col">{a.name}</th>
          <th scope="col">{b.name}</th>
        </tr>
      </thead>
      <tbody>
        {rowsA.map(([label, va], i) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>{va}</td>
            <td>{rowsB[i][1]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* ---------- inventory: multi-facet filter + comparison ---------- */

export function Inventory() {
  const [brandF, setBrandF] = useState("all");
  const [yearF, setYearF] = useState("all");
  const [kmF, setKmF] = useState("all");
  const [priceF, setPriceF] = useState("all");
  const [sort, setSort] = useState<SortId>("new");
  const [sel, setSel] = useState<string[]>([]);
  const [cmpOpen, setCmpOpen] = useState(false);

  const brands = useMemo(() => Array.from(new Set(cars.map((c) => c.brand))), []);
  const years = useMemo(() => Array.from(new Set(cars.map((c) => c.year))).sort((a, b) => b - a), []);

  const list = useMemo(() => {
    const kmOpt = kmRanges.find((r) => r.id === kmF) ?? kmRanges[0];
    const priceOpt = priceRanges.find((r) => r.id === priceF) ?? priceRanges[0];
    const out = cars.filter(
      (c) =>
        (brandF === "all" || c.brand === brandF) &&
        (yearF === "all" || c.year === Number(yearF)) &&
        kmOpt.test(c.km) &&
        priceOpt.test(c.price),
    );
    const sorted = [...out];
    if (sort === "cheap") sorted.sort((a, b) => a.price - b.price);
    else if (sort === "expensive") sorted.sort((a, b) => b.price - a.price);
    else if (sort === "km") sorted.sort((a, b) => a.km - b.km);
    else sorted.sort((a, b) => b.year - a.year);
    return sorted;
  }, [brandF, yearF, kmF, priceF, sort]);

  const toggle = (id: string) => {
    setSel((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 2 ? prev : [...prev, id],
    );
  };

  const reset = () => {
    setBrandF("all");
    setYearF("all");
    setKmF("all");
    setPriceF("all");
    setSort("new");
  };

  const picked = sel.map((id) => cars.find((c) => c.id === id)).filter((c): c is Car => Boolean(c));
  const cmpA = picked[0];
  const cmpB = picked[1];
  const isFiltering = brandF !== "all" || yearF !== "all" || kmF !== "all" || priceF !== "all";

  return (
    <div>
      <div className="filters" role="group" aria-label="Inventory filters">
        <div>
          <label className="field-label" htmlFor="f-brand">Brand</label>
          <select id="f-brand" className="u-select" value={brandF} onChange={(e) => setBrandF(e.target.value)}>
            <option value="all">All brands</option>
            {brands.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="f-year">Model year</label>
          <select id="f-year" className="u-select" value={yearF} onChange={(e) => setYearF(e.target.value)}>
            <option value="all">All years</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>{y}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="f-km">Mileage range</label>
          <select id="f-km" className="u-select" value={kmF} onChange={(e) => setKmF(e.target.value)}>
            {kmRanges.map((r) => (
              <option key={r.id} value={r.id}>{r.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="f-price">Price range</label>
          <select id="f-price" className="u-select" value={priceF} onChange={(e) => setPriceF(e.target.value)}>
            {priceRanges.map((r) => (
              <option key={r.id} value={r.id}>{r.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="f-sort">Sort by</label>
          <select id="f-sort" className="u-select" value={sort} onChange={(e) => setSort(e.target.value as SortId)}>
            {sortOptions.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="counter-row">
        <p className="counter" aria-live="polite">
          <b>{list.length}</b> cars match the current filters, out of {cars.length} in stock
        </p>
        {isFiltering ? (
          <button type="button" className="btn btn-line" style={{ padding: "7px 16px", fontSize: 13 }} onClick={reset}>
            Clear filters
          </button>
        ) : null}
      </div>

      <div>
        {list.length === 0 ? (
          <div className="empty-state">
            <p>No car on our bays matches these filters. Widen the filters, or submit the model you want on the trade-in page and we will go looking for you.</p>
            <button type="button" className="btn btn-line" onClick={reset}>
              Show the full inventory
            </button>
          </div>
        ) : (
          list.map((c, i) => (
            <Reveal key={c.id} delay={Math.min(i * 40, 240)}>
              <CarRow
                car={c}
                showCompare
                selected={sel.includes(c.id)}
                onToggle={toggle}
                disableToggle={sel.length >= 2}
              />
            </Reveal>
          ))
        )}
      </div>

      {sel.length > 0 ? (
        <div className="cmp-bar" aria-label="Comparison bar">
          <div className="u-container cmp-bar-in">
            {picked.map((c) => (
              <span className="picked" key={c.id}>{c.name}</span>
            ))}
            {sel.length < 2 ? (
              <span className="hint">Pick one more car to compare.</span>
            ) : (
              <span className="hint">Two cars are selected.</span>
            )}
            <button type="button" disabled={sel.length !== 2} onClick={() => setCmpOpen(true)}>
              Compare the two cars
            </button>
            <button type="button" onClick={() => setSel([])}>
              Clear selection
            </button>
          </div>
        </div>
      ) : null}

      <Modal open={cmpOpen} onClose={() => setCmpOpen(false)} title="Two-car comparison">
        {cmpA && cmpB ? (
          <>
            <CompareTable a={cmpA} b={cmpB} />
            <div style={{ display: "flex", gap: 12, marginTop: 18, flexWrap: "wrap" }}>
              {cmpA.href ? (
                <Link className="btn btn-line" href={cmpA.href}>Test sheet — {cmpA.name}</Link>
              ) : null}
              {cmpB.href ? (
                <Link className="btn btn-line" href={cmpB.href}>Test sheet — {cmpB.name}</Link>
              ) : null}
            </div>
          </>
        ) : null}
      </Modal>
    </div>
  );
}

/* ---------- car test sheet ---------- */

export function CarDetail({ d }: { d: CarDetailData }) {
  return (
    <article>
      <div className="u-container detail-head">
        <Link className="backlink" href="/en/arian-motors/inventory/">
          Back to inventory
        </Link>
        <h1 style={{ marginTop: 10 }}>{d.name}</h1>
        <p className="lead" style={{ marginTop: 10 }}>{d.tagline}</p>
        <div className="price-strip">
          <b>{tomanEn(d.price)}</b>
          <span>Listed price — inspection and transfer included in this figure</span>
          {d.status !== "Available" ? <span className="badge">{d.status}</span> : null}
        </div>
        <div className="hero-actions">
          <Link className="btn btn-solid" href="/en/arian-motors/contact/">
            Book a test drive
          </Link>
          <a className="btn btn-line" href="#checkpoints">
            Key checkpoints
          </a>
        </div>
      </div>

      <section className="u-container" style={{ borderTop: "none", paddingBottom: 0 }}>
        <figure className="detail-hero">
          <img src={d.heroImage.src} alt={d.heroImage.alt} width={1344} height={768} />
          <figcaption>{d.heroImage.caption}</figcaption>
        </figure>
      </section>

      <section className="u-container">
        <div className="detail-grid">
          <div>
            <h2>Technical specifications</h2>
            <p className="sec-note">Everything below is taken from the gallery's independent inspection report.</p>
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
          <div id="checkpoints">
            <h2>Key checkpoints</h2>
            <p className="sec-note">12 key items out of 180 checkpoints; the full report can be read at the gallery.</p>
            <div className="ck-legend">
              <span>
                <span className="dot dot-pass" style={{ background: "var(--ok)", borderColor: "var(--ok)" }} aria-hidden="true" />
                Pass
              </span>
              <span>
                <span className="dot dot-warn" style={{ background: "var(--warn)", borderColor: "var(--warn)" }} aria-hidden="true" />
                Needs attention
              </span>
            </div>
            <div>
              {d.ckpts.map((ck) => (
                <div className="ck-row" key={ck.item}>
                  <span
                    className={cn("dot", ck.state === "pass" ? "dot-pass" : "dot-warn")}
                    style={ck.state === "pass" ? { background: "var(--ok)", borderColor: "var(--ok)" } : { background: "var(--warn)", borderColor: "var(--warn)" }}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="ck-item">{ck.item}</p>
                    {ck.note ? <p className="ck-note">{ck.note}</p> : null}
                  </div>
                </div>
              ))}
            </div>
            <p className="ck-sum">
              180-point summary: <b>{d.ckptSummary.pass}</b> pass, <b>{d.ckptSummary.warn}</b> need attention — nothing disqualifying.
            </p>
          </div>
        </div>
      </section>

      <section className="u-container">
        <h2>Service history</h2>
        <p className="sec-note">The service book has been kept up to date from day one.</p>
        <table className="svc-table">
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Odometer</th>
              <th scope="col">Service</th>
              <th scope="col">Performed at</th>
            </tr>
          </thead>
          <tbody>
            {d.serviceHistory.map((s) => (
              <tr key={s.date + s.km}>
                <td className="mono">{s.date}</td>
                <td>{s.km}</td>
                <td>{s.what}</td>
                <td>{s.where}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ marginTop: 22 }}>
          {d.notes.map((n, i) => (
            <p key={i} style={{ marginBottom: 12 }}>{n}</p>
          ))}
        </div>
      </section>

      <section className="u-container">
        <h2>Photo gallery</h2>
        <p className="sec-note">Tap any image to enlarge it.</p>
        <Lightbox photos={d.gallery} />
      </section>

      <section className="cta-band">
        <div className="u-container cta-in">
          <div>
            <h2>See this car in person</h2>
            <p>Expressway test drives are arranged through the office; the full test sheet can also be read at the gallery.</p>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link className="btn btn-solid" href="/en/arian-motors/contact/">
              Book a test drive
            </Link>
            <Link className="btn btn-line" href="/en/arian-motors/inventory/">
              Other cars
            </Link>
          </div>
        </div>
      </section>
    </article>
  );
}

/* ---------- trade estimator ---------- */

export function TradeEstimator() {
  const [model, setModel] = useState("");
  const [year, setYear] = useState("2025");
  const [km, setKm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<TradeResult | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!model) errs.model = "Select a vehicle model.";
    const kmNum = Number(km.replace(/[^\d]/g, ""));
    if (!kmNum || kmNum < 500 || kmNum > 400000) {
      errs.km = "Enter a mileage between 500 and 400,000 km.";
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setResult(estimateTrade(model, Number(year), kmNum));
  };

  return (
    <div className="trade-grid">
      <form onSubmit={submit} noValidate className="panel">
        <Field label="Vehicle model" error={errors.model} required>
          <select className="u-select" value={model} onChange={(e) => setModel(e.target.value)}>
            <option value="">Select</option>
            {cars.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Model year" required>
          <select className="u-select" value={year} onChange={(e) => setYear(e.target.value)}>
            {tradeYears.map((y) => (
              <option key={y} value={String(y)}>{y}</option>
            ))}
          </select>
        </Field>
        <Field label="Mileage (km)" error={errors.km} required>
          <input
            className="u-input mono"
            inputMode="numeric"
            placeholder="e.g. 45000"
            value={km}
            onChange={(e) => setKm(e.target.value)}
          />
        </Field>
        <button type="submit" className="btn btn-solid">
          Estimate the trade-in range
        </button>
        <p className="fine-print">{tradeNote}</p>
      </form>

      <div>
        {result ? (
          <div className="panel" role="status">
            <h2>Suggested acceptance range</h2>
            <div className="est-range">
              <b>{tomanEn(result.low)}</b>
              <span>to</span>
              <b>{tomanEn(result.high)}</b>
            </div>
            <div className="est-lines">
              <div>
                <span>Today's market baseline</span>
                <span>{tomanEn(result.base)}</span>
              </div>
              <div>
                <span>Model-year adjustment</span>
                <span>{result.yearDropPct > 0 ? "−" + result.yearDropPct + "%" : "No deduction"}</span>
              </div>
              <div>
                <span>Mileage adjustment</span>
                <span>
                  {result.kmAdjPct === 0
                    ? "No adjustment"
                    : result.kmAdjPct > 0
                      ? "+" + result.kmAdjPct + "% (low mileage)"
                      : "−" + Math.abs(result.kmAdjPct) + "% (high mileage)"}
                </span>
              </div>
            </div>
            <p className="fine-print" style={{ marginTop: 14 }}>
              The acceptance range is what the gallery offers for a cash buy-out or as a deduction from the price of a new car.
            </p>
            <Link className="btn btn-line" href="/en/arian-motors/contact/" style={{ marginTop: 16 }}>
              Book an in-person appraisal
            </Link>
          </div>
        ) : (
          <div className="panel">
            <h2>How the estimate works</h2>
            <p style={{ marginTop: 10, color: "var(--muted)", fontSize: 14.5 }}>
              Each model starts from today's market price. The model year and the mileage then adjust it
              through the gallery's in-house table; the output is a range, not a single figure. Colour,
              title and body condition are factored in during the in-person appraisal.
            </p>
            <p className="fine-print" style={{ marginTop: 14 }}>
              The adjustment table is written down and can be seen at the gallery office; there are no hidden costs.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- test-drive booking ---------- */

export function DriveBooking() {
  const drives = useDemoList("arian.drives");
  const dateRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [car, setCar] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [last, setLast] = useState<{ code: string; phone: string } | null>(null);

  useEffect(() => {
    if (dateRef.current) {
      dateRef.current.min = todayISO();
      dateRef.current.max = todayISO(21);
    }
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 3) errs.name = "Enter your full name.";
    const ph = phone.replace(/[^\d]/g, "");
    if (!/^09\d{9}$/.test(ph)) errs.phone = "Enter the mobile number in 0912… format.";
    if (!car) errs.car = "Pick the car you want to drive.";
    if (!date) errs.date = "Pick a date.";
    else if (date < todayISO() || date > todayISO(21)) errs.date = "The date must fall within the next three weeks.";
    if (!time) errs.time = "Pick a time slot.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const code = makeCode("AR", false);
    drives.add({ name: name.trim(), phone: ph, car, date, time, code });
    setLast({ code, phone: ph });
  };

  return (
    <div>
      {last ? (
        <div className="ok-note" role="status" style={{ marginBottom: 20 }}>
          <p>
            Test-drive booking confirmed. Tracking code: <b>{last.code}</b>
          </p>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 6 }}>
            Final confirmation happens over the phone on the number you left. Bookings can be made up to three weeks ahead.
          </p>
        </div>
      ) : null}

      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <Field label="Full name" error={errors.name} required>
            <input className="u-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </Field>
          <Field label="Mobile" error={errors.phone} required>
            <input
              className="u-input mono"
              inputMode="tel"
              dir="ltr"
              placeholder="0912…"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
            />
          </Field>
        </div>
        <Field label="Vehicle" error={errors.car} required>
          <select className="u-select" value={car} onChange={(e) => setCar(e.target.value)}>
            <option value="">Select</option>
            {cars
              .filter((c) => c.status === "Available")
              .map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name} — {c.year} model
                </option>
              ))}
          </select>
        </Field>
        <div className="form-grid">
          <Field label="Date" error={errors.date} required>
            <input ref={dateRef} className="u-input mono" type="date" dir="ltr" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Time" error={errors.time} required>
            <select className="u-select" value={time} onChange={(e) => setTime(e.target.value)}>
              <option value="">Select</option>
              {driveSlots.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </Field>
        </div>
        <button type="submit" className="btn btn-solid">
          Confirm the test-drive booking
        </button>
        <p className="fine-print">
          This form is a demo; the booking is stored in your browser and no real call is made.
        </p>
      </form>

      {drives.ready && drives.items.length > 0 ? (
        <div className="drive-list">
          <h3 style={{ margin: "18px 0 4px" }}>Bookings saved in this browser</h3>
          {drives.items.map((it) => {
            const rec = it as { car?: string; date?: string; time?: string; name?: string };
            return (
              <div className="drive-row" key={it.id}>
                <span className="code">{it.code}</span>
                <span className="meta">
                  <b>{rec.car ?? "—"}</b> — {rec.date ? enDate(rec.date) : "—"}, at {rec.time ?? "—"}, for {rec.name ?? "—"}
                </span>
                <button type="button" onClick={() => drives.remove(it.id)}>
                  Delete booking
                </button>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/* ---------- line-art SVG car (services) ---------- */

export function CarSvg() {
  return (
    <svg className="car-svg" viewBox="0 0 640 300" fill="none" role="img" aria-label="Line drawing of a car on the inspection bay">
      <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M28 232 H612" strokeWidth="1.8" />
        <path
          d="M56 232 l-12 12 M120 232 l-12 12 M184 232 l-12 12 M248 232 l-12 12 M312 232 l-12 12 M376 232 l-12 12 M440 232 l-12 12 M504 232 l-12 12 M568 232 l-12 12"
          opacity="0.5"
          strokeWidth="1"
        />
        <path d="M48 196 L92 196 A44 44 0 0 1 184 196 L408 196 A44 44 0 0 1 496 196 L552 196 L552 172 C552 152 544 142 528 135 C512 126 492 122 470 119 L414 79 C406 70 396 66 382 66 L280 66 C266 66 256 70 248 78 L204 113 C184 119 168 122 150 124 L88 132 C64 136 48 148 48 170 Z" />
        <path d="M226 106 L260 80 C266 74 274 72 284 72 L370 72 C380 72 386 74 392 80 L424 106 Z" opacity="0.85" />
        <path d="M318 72 L318 106" opacity="0.7" />
        <path d="M322 112 L322 190" opacity="0.7" />
        <path d="M432 110 L432 190" opacity="0.7" />
        <path d="M288 130 h22 M382 130 h22" opacity="0.7" />
        <path d="M226 106 l14 -10 l8 10" opacity="0.8" />
        <path d="M58 146 L94 141 L90 152 L60 154 Z" opacity="0.8" />
        <path d="M546 126 L532 123 L534 134 L546 136 Z" opacity="0.8" />
        <path d="M56 176 L98 174" opacity="0.55" />
        <circle cx="496" cy="142" r="6" opacity="0.7" />
        <circle cx="140" cy="196" r="34" />
        <circle cx="140" cy="196" r="21" opacity="0.85" />
        <circle cx="140" cy="196" r="5" opacity="0.85" />
        <path d="M140 196 L140 175 M140 196 L120 189.5 M140 196 L127.7 213 M140 196 L152.3 213 M140 196 L160 189.5" opacity="0.75" />
        <circle cx="452" cy="196" r="34" />
        <circle cx="452" cy="196" r="21" opacity="0.85" />
        <circle cx="452" cy="196" r="5" opacity="0.85" />
        <path d="M452 196 L452 175 M452 196 L432 189.5 M452 196 L439.7 213 M452 196 L464.3 213 M452 196 L472 189.5" opacity="0.75" />
        <path d="M588 66 V196 M582 66 H594 M582 196 H594" opacity="0.45" strokeWidth="1" />
        <path d="M48 258 H552 M48 252 V264 M552 252 V264" opacity="0.45" strokeWidth="1" />
      </g>
    </svg>
  );
}

/* ---------- cta band ---------- */

export function CtaBand({ title, text, href, label }: { title: string; text: string; href: string; label: string }) {
  return (
    <section className="cta-band">
      <div className="u-container cta-in">
        <div>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        <Link className="btn btn-solid" href={href}>
          {label}
        </Link>
      </div>
    </section>
  );
}
