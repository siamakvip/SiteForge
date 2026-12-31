"use client";

/* Site-specific components for صنعت‌گستر سبلان (client island). */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { Menu, X, ArrowUp, ArrowDown, Trash2 } from "lucide-react";
import { DemoFooter, Field, isEmail, cn } from "@/lib/ui";
import { makeCode, useDemoList, toFaDigits } from "@/lib/demo";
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
} from "./content";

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
    return current === h || (h !== "/sabalan-industry" && current.startsWith(h + "/"));
  };

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/sabalan-industry/" className="brand">
          <span className="brand-name">{brand.name}</span>
          <span className="brand-sub">ماشین‌آلات بسته‌بندی و نوار نقاله</span>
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
              aria-current={isActive(n.href) ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {n.label}
            </Link>
          ))}
          <Link href="/sabalan-industry/contact/" className="nav-cta" onClick={() => setOpen(false)}>
            استعلام فنی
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
            ساخت، نصب، آموزش و سرویس دوره‌ای — همه در کارخانهٔ خودمان.
          </p>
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
        </div>
        <div>
          <p className="foot-title">تماس</p>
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
        <span className="mrow-cat">{m.cat} — صنعت {m.industry}</span>
      </span>
      <span className="mrow-cap">ظرفیت: {m.capLabel}</span>
      <span className="mrow-cat">{m.capBucket === "بالا" ? "پرظرفیت" : m.capBucket === "متوسط" ? "میان‌ظرفیت" : "کم‌ظرفیت"}</span>
      <span className="mrow-link">{m.href ? "برگهٔ فنی" : "استعلام"}</span>
    </>
  );
  return m.href ? (
    <Link href={m.href} className="mrow">
      {inner}
    </Link>
  ) : (
    <Link href="/sabalan-industry/contact/" className="mrow">
      {inner}
    </Link>
  );
}

export function MachineIndex({ withFilters = false }: { withFilters?: boolean }) {
  const [cat, setCat] = useState<string>("همهٔ دسته‌ها");
  const [industry, setIndustry] = useState<string>("همهٔ صنعت‌ها");
  const [bucket, setBucket] = useState<string>("همهٔ ظرفیت‌ها");

  const list = machines.filter(
    (m) =>
      (cat === "همهٔ دسته‌ها" || m.cat === cat) &&
      (industry === "همهٔ صنعت‌ها" || m.industry === industry) &&
      (bucket === "همهٔ ظرفیت‌ها" || m.capBucket === bucket),
  );

  return (
    <div>
      {withFilters ? (
        <div className="filters">
          <div className="filter-row">
            <span className="filter-label">دستهٔ ماشین</span>
            <div className="chips" role="group" aria-label="فیلتر دستهٔ ماشین">
              {machineCats.map((c) => (
                <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-row">
            <span className="filter-label">صنعت</span>
            <div className="chips" role="group" aria-label="فیلتر صنعت">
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
            <span className="filter-label">ظرفیت</span>
            <select
              className="filter-select"
              value={bucket}
              aria-label="فیلتر ظرفیت"
              onChange={(e) => setBucket(e.target.value)}
            >
              {machineBuckets.map((b) => (
                <option key={b} value={b}>
                  {b === "همهٔ ظرفیت‌ها" ? b : b === "کم" ? "کم‌ظرفیت" : b === "متوسط" ? "میان‌ظرفیت" : "پرظرفیت"}
                </option>
              ))}
            </select>
            <span className="filter-count" aria-live="polite">
              {toFaDigits(list.length)} دستگاه از {toFaDigits(machines.length)}
            </span>
          </div>
        </div>
      ) : null}

      <div aria-live="polite">
        {list.length === 0 ? (
          <div className="empty-state">
            <p>با این ترکیب، دستگاهی در فهرست نیست. فیلترها را بازتر کنید یا برای خط سفارشی استعلام بدهید.</p>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setCat("همهٔ دسته‌ها");
                setIndustry("همهٔ صنعت‌ها");
                setBucket("همهٔ ظرفیت‌ها");
              }}
            >
              بازکردن همهٔ فیلترها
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
        <p className="hero-kicker">سازندهٔ ماشین‌آلات بسته‌بندی و نوار نقاله — از ۱۳۷۸</p>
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
          <Link href="/sabalan-industry/products/" className="btn btn-acc">
            دیدن ماشین‌آلات
          </Link>
          <Link href="/sabalan-industry/contact/" className="btn btn-ghost">
            استعلام فنی
          </Link>
        </div>
        <p className="hero-strip">
          کدهای سری فعلی: <span className="mono">{hero.modelStrip}</span>
        </p>
      </div>
      <figure className="hero-fig">
        <img src={hero.image.src} alt={hero.image.alt} width={1344} height={768} />
        <figcaption>
          <span>{hero.caption}</span>
          <span className="mono">SB / EST. 1378</span>
        </figcaption>
      </figure>
    </div>
  );
}

/* ---------- isometric packaging line ---------- */

/* مختصات صحنه: viewBox 1000×560، محور ایزومتریک ۲:۱ */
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
            aria-label="شماتیک ایزومتریک خط بسته‌بندی: هاپر تغذیه، سلول‌های زنجیری، ایستگاه حرارتی، برش سانتریفیوژی و تابلوی کنترل"
          >
            {/* کف سالن */}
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

/* ---------- جدول ظرفیت قابل مرتب‌سازی ---------- */

type SortKey = "name" | "client" | "cap" | "year";
type SortState = { key: SortKey; dir: 1 | -1 } | null;

export function CapacityTable() {
  const [sort, setSort] = useState<SortState>(null);

  const rows = [...lines].sort((a, b) => {
    if (!sort) return 0;
    const va = a[sort.key];
    const vb = b[sort.key];
    if (typeof va === "number" && typeof vb === "number") return (va - vb) * sort.dir;
    return String(va).localeCompare(String(vb), "fa") * sort.dir;
  });

  const toggle = (key: SortKey) => {
    setSort((s) =>
      s && s.key === key ? { key, dir: (s.dir * -1) as 1 | -1 } : { key, dir: key === "year" ? -1 : 1 },
    );
  };

  const cols: Array<{ key: SortKey | "unit"; label: string; sortable?: boolean }> = [
    { key: "name", label: "خط", sortable: true },
    { key: "client", label: "کارفرما", sortable: true },
    { key: "cap", label: "ظرفیت عددی", sortable: true },
    { key: "unit", label: "واحد" },
    { key: "year", label: "سال", sortable: true },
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
              <td className="num">{toFaDigits(r.cap)}</td>
              <td>{r.unit}</td>
              <td>{toFaDigits(r.year)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p style={{ color: "var(--muted)", fontSize: 12.5, marginTop: 8 }}>
        برای مرتب‌سازی، سرستون‌ها را بزنید. ظرفیت عددی با واحد همان سطر خوانده شود.
      </p>
    </div>
  );
}

/* ---------- برگهٔ فنی دستگاه ---------- */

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
            <h3 style={{ marginTop: 26, marginBottom: 12 }}>قطعات مصرفی و فاصلهٔ تعویض</h3>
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
              <b>گارانتی و شرایط آن</b>
              {d.warranty}
            </div>
          </div>
          <div>
            <figure className="sheet-img">
              <img src={d.img} alt={d.imgAlt} width={900} height={675} loading="lazy" />
              <figcaption>تصویر سری فعلی در سالن مونتاژ — کد <span className="mono">{d.code}</span></figcaption>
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

/* ---------- فرم استعلام ---------- */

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

function QuoteList() {
  const { items, remove, ready } = useDemoList("sab.quotes");
  if (!ready || items.length === 0) return null;
  const quotes = items as QuoteEntry[];
  return (
    <div className="q-list">
      <p className="foot-title" style={{ marginBottom: 4 }}>
        استعلام‌های ثبت‌شده در این مرورگر
      </p>
      {quotes.map((q) => (
        <div key={q.id} className="q-row">
          <span className="q-code">{q.code}</span>
          <span>
            {q.product}
            <br />
            <span className="q-meta">
              {q.name} — {q.capacity} — سالن {q.area} متر مربع
            </span>
          </span>
          <span className="q-meta">
            {new Date(q.createdAt).toLocaleDateString("fa-IR")}
          </span>
          <button type="button" className="q-del" aria-label={`حذف استعلام ${q.code}`} onClick={() => remove(q.id)}>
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
    if (name.trim().length < 2) errs.name = "نام یا نام شرکت را بنویسید.";
    const asciiReach = reach
      .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
    const digits = asciiReach.replace(/\D/g, "");
    if (!isEmail(asciiReach) && digits.length < 8) errs.reach = "شمارهٔ تلفن یا ایمیل معتبر بنویسید.";
    const areaNum = Number(area);
    if (!area || Number.isNaN(areaNum) || areaNum < 20) errs.area = "متراژ سالن را با عدد بنویسید (حداقل ۲۰).";
    if (note.trim().length < 15) errs.note = "چند جمله دربارهٔ محصول و ریتم خط بنویسید تا پیش‌فاکتور دقیق‌تر شود.";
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
          <b>استعلام ثبت شد</b>
          کد پیگیری: <span className="q-code">{code}</span>
          <br />
          <span style={{ fontSize: 13.5 }}>
            کارشناس فروش فنی معمولاً تا دو روز کاری پاسخ می‌دهد. اگر خط در حال توقف است، تلفن کارخانه سریع‌تر است.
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
          ثبت استعلام دیگر
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="نام و نام شرکت" error={errors.name} required>
        <input
          className="u-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="organization"
        />
      </Field>
      <Field label="راه تماس — تلفن یا ایمیل" error={errors.reach} required>
        <input
          className="u-input"
          value={reach}
          onChange={(e) => setReach(e.target.value)}
          autoComplete="email"
          inputMode="email"
        />
      </Field>
      <Field label="محصول موردنیاز">
        <select className="u-select" value={product} onChange={(e) => setProduct(e.target.value)}>
          {contact.products.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </Field>
      <Field label="ظرفیت موردنیاز">
        <select className="u-select" value={capacity} onChange={(e) => setCapacity(e.target.value)}>
          {contact.capacities.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Field>
      <Field label="متراژ سالن (متر مربع)" error={errors.area} required>
        <input
          className="u-input"
          type="number"
          min={20}
          inputMode="numeric"
          value={area}
          onChange={(e) => setArea(e.target.value)}
        />
      </Field>
      <Field label="توضیح فنی — محصول، بسته‌بندی فعلی، ریتم خط" error={errors.note} required>
        <textarea className="u-textarea" value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <button type="submit" className="btn btn-acc">
        ثبت استعلام
      </button>
      <p className="form-note">
        این فرم نمایشی است و پاسخ واقعی ارسال نمی‌شود؛ کد پیگیری در همین مرورگر ذخیره می‌شود.
      </p>
      <QuoteList />
    </form>
  );
}
