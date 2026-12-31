"use client";

/* کامپوننت‌های تعاملی املاک هفت‌آسمان (client island).
 * همهٔ ارقامِ نمایش‌داده‌شده فارسی است: faNum/toFaDigits از lib/demo. */

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Clock, Heart, MapPin, Menu, Phone, Search, Trash2, X } from "lucide-react";
import { DemoFooter, Field, Lightbox, Reveal, useLocalStorage, cn } from "@/lib/ui";
import { faNum, makeCode, toFaDigits, useDemoList } from "@/lib/demo";
import {
  brand,
  budgetOptions,
  formTopics,
  hero,
  inBudget,
  listingDetails,
  listings,
  nav,
  offices,
  regions,
  roomOptions,
  sortOptions,
  typeOptions,
  visitSlots,
  type Listing,
  type ListingDetail,
  type Office,
} from "./content";

/* ---------- helpers ---------- */

const priceFa = (p: number): string => toFaDigits(String(p).replace(".", "٫"));

const normDigits = (s: string): string =>
  s
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

const mOf = (x: number): string => toFaDigits((x / 1e6).toFixed(1).replace(".", "٫"));
const bOf = (x: number): string => toFaDigits((x / 1e9).toFixed(1).replace(".", "٫"));

/* ---------- علاقه‌مندی‌ها (localStorage «haft.favs») ---------- */

const FAVS_KEY = "haft.favs";
const FAVS_EVENT = "haft:favs";

function readFavs(): string[] {
  try {
    const raw = window.localStorage.getItem(FAVS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed.filter((x) => typeof x === "string") as string[]) : [];
  } catch {
    return [];
  }
}

function useFavs(): [string[], (id: string) => void] {
  const [favs, setFavs] = useState<string[]>([]);
  useEffect(() => {
    setFavs(readFavs());
    const sync = () => setFavs(readFavs());
    window.addEventListener(FAVS_EVENT, sync);
    return () => window.removeEventListener(FAVS_EVENT, sync);
  }, []);
  const toggle = (id: string) => {
    const cur = readFavs();
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    try {
      window.localStorage.setItem(FAVS_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event(FAVS_EVENT));
  };
  return [favs, toggle];
}

function FavButton({ id, className }: { id: string; className?: string }) {
  const [favs, toggle] = useFavs();
  const on = favs.includes(id);
  return (
    <button
      type="button"
      className={cn("fav", className)}
      aria-pressed={on}
      aria-label={on ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
      onClick={() => toggle(id)}
    >
      <Heart size={16} aria-hidden="true" fill={on ? "currentColor" : "none"} />
    </button>
  );
}

/* ---------- نوار بالا ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [favs] = useFavs();
  const clean = pathname.replace(/\/+$/, "") || "/";
  const isActive = (href: string) => {
    const base = href.replace(/\/+$/, "");
    return clean === base || (base !== "/haft-aseman" && clean.startsWith(`${base}/`));
  };

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/haft-aseman/" className="brand">
          <span className="brand-mark" aria-hidden="true">ه</span>
          <b>املاک هفت‌آسمان</b>
        </Link>
        <nav id="hf-nav" className={cn("nav-links", open && "open")} aria-label="فهرست اصلی">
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
          <Link href="/haft-aseman/contact/" className="nav-cta" onClick={() => setOpen(false)}>
            تماس و دفترها
          </Link>
        </nav>
        <div className="topbar-actions">
          <Link href="/haft-aseman/listings/?favs=1" className="fav-badge" aria-label="علاقه‌مندی‌های من">
            <Heart size={15} aria-hidden="true" />
            <span className="fav-count" suppressHydrationWarning>
              {faNum(favs.length)}
            </span>
          </Link>
          <button
            type="button"
            className="burger"
            aria-expanded={open}
            aria-controls="hf-nav"
            aria-label="باز و بسته کردن فهرست"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  );
}

/* ---------- فوتر ---------- */

export function SiteFooter() {
  return (
    <footer>
      <div className="u-container foot-grid">
        <div>
          <p className="foot-title">{brand.name}</p>
          <p className="foot-note" style={{ maxWidth: "38ch" }}>
            {brand.tagline}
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
          <Link href="/haft-aseman/contact/">تماس و دفترها</Link>
        </div>
        <div>
          <p className="foot-title">دفترها</p>
          {offices.map((o) => (
            <p key={o.name} style={{ color: "var(--muted)", fontSize: 13.5, margin: "6px 0" }}>
              <b style={{ color: "var(--ink)" }}>{o.name}:</b> {o.phone} — {o.hours}
            </p>
          ))}
        </div>
      </div>
    </footer>
  );
}

/* ---------- جستجوی سه‌فیلدی Hero ---------- */

export function HeroSearch() {
  const router = useRouter();
  const [region, setRegion] = useState("all");
  const [type, setType] = useState("all");
  const [budget, setBudget] = useState("all");

  const go = (e: FormEvent) => {
    e.preventDefault();
    const q = new URLSearchParams();
    if (region !== "all") q.set("region", region);
    if (type !== "all") q.set("type", type);
    if (budget !== "all") q.set("budget", budget);
    const qs = q.toString();
    router.push(qs ? `/haft-aseman/listings/?${qs}` : "/haft-aseman/listings/");
  };

  return (
    <form onSubmit={go} noValidate>
      <Field label="منطقه">
        <select className="u-select" value={region} onChange={(e) => setRegion(e.target.value)}>
          <option value="all">همهٔ مناطق</option>
          {regions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </Field>
      <Field label="نوع ملک">
        <select className="u-select" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="all">همهٔ انواع</option>
          {typeOptions.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </Field>
      <Field label="بودجه">
        <select className="u-select" value={budget} onChange={(e) => setBudget(e.target.value)}>
          {budgetOptions.map((o) => (
            <option key={o.v} value={o.v}>
              {o.label}
            </option>
          ))}
        </select>
      </Field>
      <button type="submit" className="btn btn-solid">
        <Search size={16} aria-hidden="true" />
        {hero.search.submit}
      </button>
      <p className="form-hint">{hero.search.note}</p>
    </form>
  );
}

/* ---------- Hero صفحهٔ اصلی ---------- */

export function Hero() {
  const f = listings[0];
  return (
    <section className="hero">
      <div className="u-container hero-in">
        <div>
          <p className="kick">{hero.kick}</p>
          <h1 className="hero-title">
            {hero.title[0]}
            <br />
            {hero.title[1]}
          </h1>
          <p className="hero-lead">{hero.lead}</p>
          <p className="hero-claim">{brand.claim}</p>
          <Link href={`/haft-aseman/listings/${f.id}/`} className="hero-featured">
            <img src={hero.image.src} alt={hero.image.alt} width={1344} height={768} />
            <span>
              <span className="hf-cap" style={{ display: "block" }}>{hero.caption}</span>
              <span className="hf-title" style={{ display: "block" }}>{f.title}</span>
              <span className="hf-price">{priceFa(f.price)} میلیارد تومان</span>
            </span>
          </Link>
        </div>
        <div className="search-card">
          <h2>{hero.search.title}</h2>
          <div style={{ marginTop: 16 }}>
            <HeroSearch />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- کارت ملک ---------- */

export function ListingCard({ l }: { l: Listing }) {
  const hasDetail = listingDetails[l.id] !== undefined;
  const href = `/haft-aseman/listings/${l.id}/`;
  return (
    <article className="prop-card">
      <div className="prop-media">
        {hasDetail ? (
          <Link href={href} aria-label={l.title}>
            <img src={l.image} alt={l.imageAlt} loading="lazy" width={900} height={675} />
          </Link>
        ) : (
          <img src={l.image} alt={l.imageAlt} loading="lazy" width={900} height={675} />
        )}
        {l.isNew ? <span className="prop-flag">جدید</span> : null}
        <FavButton id={l.id} />
      </div>
      <div className="prop-body">
        <div className="prop-chips">
          <span className="chip">{l.region}</span>
          <span className="chip">{l.type}</span>
          {l.highlights.map((h) => (
            <span key={h} className="chip">
              {h}
            </span>
          ))}
        </div>
        <h3 className="prop-title">{hasDetail ? <Link href={href}>{l.title}</Link> : l.title}</h3>
        <dl className="prop-metrics">
          <div>
            <dt>متراژ</dt>
            <dd>{faNum(l.meter)} متر</dd>
          </div>
          <div>
            <dt>خواب</dt>
            <dd>{faNum(l.rooms)}</dd>
          </div>
          <div>
            <dt>سال ساخت</dt>
            <dd>{l.builtYear}</dd>
          </div>
        </dl>
        <p className="prop-price">
          <b>{priceFa(l.price)}</b> میلیارد تومان
          <span style={{ fontSize: 12 }}> — هر متر {l.perMeter}</span>
        </p>
        <p className="prop-blurb">{l.blurb}</p>
        <div className="prop-foot">
          {hasDetail ? (
            <Link href={href} className="btn btn-line btn-sm">
              جزئیات و برگهٔ قیمت
            </Link>
          ) : (
            <Link href="/haft-aseman/contact/" className="btn btn-line btn-sm">
              هماهنگی بازدید
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

/* ---------- فهرست املاک: فیلتر + مرتب‌سازی + علاقه‌مندی ---------- */

export function ListingsExplorer() {
  const [region, setRegion] = useState("all");
  const [type, setType] = useState("all");
  const [budget, setBudget] = useState("all");
  const [rooms, setRooms] = useState("all");
  const [sort, setSort] = useState("new");
  const [onlyFavs, setOnlyFavs] = useState(false);
  const [favs] = useFavs();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const r = q.get("region");
    if (r && (regions as readonly string[]).includes(r)) setRegion(r);
    const t = q.get("type");
    if (t && (typeOptions as readonly string[]).includes(t)) setType(t);
    const b = q.get("budget");
    if (b && budgetOptions.some((o) => o.v === b)) setBudget(b);
    if (q.get("favs")) setOnlyFavs(true);
    setHydrated(true);
  }, []);

  const shown = useMemo(() => {
    const list = listings.filter(
      (l) =>
        (region === "all" || l.region === region) &&
        (type === "all" || l.type === type) &&
        inBudget(l.price, budget) &&
        (rooms === "all" || (rooms === "r2" ? l.rooms === 2 : rooms === "r3" ? l.rooms === 3 : l.rooms >= 4)) &&
        (!onlyFavs || favs.includes(l.id)),
    );
    if (sort === "cheap") return [...list].sort((a, b) => a.price - b.price);
    if (sort === "dear") return [...list].sort((a, b) => b.price - a.price);
    if (sort === "big") return [...list].sort((a, b) => b.meter - a.meter);
    return list;
  }, [region, type, budget, rooms, sort, onlyFavs, favs]);

  const isFiltered =
    region !== "all" || type !== "all" || budget !== "all" || rooms !== "all" || sort !== "new" || onlyFavs;

  const reset = () => {
    setRegion("all");
    setType("all");
    setBudget("all");
    setRooms("all");
    setSort("new");
    setOnlyFavs(false);
  };

  return (
    <div>
      <div className="filterbar">
        <div className="u-container fb-in">
          <div className="prop-chips" role="group" aria-label="فیلتر منطقه">
            <button type="button" className="chip" aria-pressed={region === "all"} onClick={() => setRegion("all")}>
              همهٔ مناطق
            </button>
            {regions.map((r) => (
              <button key={r} type="button" className="chip" aria-pressed={region === r} onClick={() => setRegion(r)}>
                {r}
              </button>
            ))}
          </div>
          <div className="fb-selects">
            <select
              className="u-select"
              aria-label="نوع ملک"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="all">همهٔ انواع</option>
              {typeOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <select
              className="u-select"
              aria-label="بودجه"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            >
              {budgetOptions.map((o) => (
                <option key={o.v} value={o.v}>
                  {o.label}
                </option>
              ))}
            </select>
            <select
              className="u-select"
              aria-label="تعداد اتاق"
              value={rooms}
              onChange={(e) => setRooms(e.target.value)}
            >
              {roomOptions.map((o) => (
                <option key={o.v} value={o.v}>
                  {o.label}
                </option>
              ))}
            </select>
            <select
              className="u-select"
              aria-label="مرتب‌سازی"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              {sortOptions.map((o) => (
                <option key={o.v} value={o.v}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="u-container" style={{ paddingBlock: "16px 8px" }}>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
          <span className="fb-count" aria-live="polite">
            <b>{faNum(shown.length)}</b> ملک از {faNum(listings.length)}
          </span>
          <button
            type="button"
            className="chip"
            aria-pressed={onlyFavs}
            onClick={() => setOnlyFavs(!onlyFavs)}
          >
            فقط علاقه‌مندی‌ها ({faNum(favs.length)})
          </button>
          {hydrated && isFiltered ? (
            <button type="button" className="sec-link" onClick={reset}>
              پاک کردن فیلترها
            </button>
          ) : null}
        </div>
      </div>

      <div className="u-container" style={{ paddingBlock: "8px 64px" }}>
        {shown.length === 0 ? (
          <div className="empty" role="status">
            <h3>ملکی با این فیلترها نیست</h3>
            <p>
              فیلتر بودجه یا منطقه را کمی بازتر کنید؛ فهرست ما هر هفته به‌روز می‌شود و می‌توانید درخواستتان را هم
              ثبت کنید.
            </p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 18, flexWrap: "wrap" }}>
              <button type="button" className="btn btn-line" onClick={reset}>
                پاک کردن فیلترها
              </button>
              <Link href="/haft-aseman/contact/" className="btn btn-solid">
                ثبت درخواست ملک
              </Link>
            </div>
          </div>
        ) : (
          <div className="prop-grid">
            {shown.map((l, i) => (
              <Reveal key={l.id} delay={Math.min(i, 4) * 40}>
                <ListingCard l={l} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- جزئیات ملک ---------- */

export function ListingDetail({ d }: { d: ListingDetail }) {
  const l = d.listing;
  return (
    <article>
      <div className="u-container detail-head">
        <div>
          <div className="prop-chips" style={{ marginBottom: 12 }}>
            <span className="chip">{l.region}</span>
            <span className="chip">{l.type}</span>
            {l.highlights.map((h) => (
              <span key={h} className="chip">
                {h}
              </span>
            ))}
          </div>
          <h1>{l.title}</h1>
        </div>
        <div className="detail-price">
          <p className="dp-num">{priceFa(l.price)}</p>
          <p className="dp-unit">میلیارد تومان — هر متر {l.perMeter}</p>
          <div className="detail-actions">
            <FavButton id={l.id} className="is-static" />
            <span className="fb-count">ذخیره در علاقه‌مندی‌ها</span>
          </div>
        </div>
      </div>

      <div className="u-container">
        <dl className="detail-meta">
          <div>
            <dt>متراژ</dt>
            <dd>{faNum(l.meter)} متر</dd>
          </div>
          <div>
            <dt>خواب</dt>
            <dd>{faNum(l.rooms)}</dd>
          </div>
          <div>
            <dt>طبقه</dt>
            <dd>{l.floor}</dd>
          </div>
          <div>
            <dt>سال ساخت</dt>
            <dd>{l.builtYear}</dd>
          </div>
          <div>
            <dt>وضعیت فهرست</dt>
            <dd>{l.isNew ? "تازه اضافه‌شده" : "فعال"}</dd>
          </div>
        </dl>
      </div>

      <section className="u-container sec-tight">
        <Lightbox photos={d.gallery} />
      </section>

      <section className="u-container sec-tight split">
        <div className="prose">
          <h2>دربارهٔ این ملک</h2>
          {d.intro.map((t, i) => (
            <p key={i} style={{ marginTop: i === 0 ? 12 : undefined }}>
              {t}
            </p>
          ))}
          <p className="sub-h">محله</p>
          <p>{d.neighborhood}</p>
        </div>
        <div style={{ display: "grid", gap: 20 }}>
          <div>
            <h3 style={{ marginBottom: 10 }}>جدول مشخصات</h3>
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
          <div className="price-note">
            <h3>{d.note.title}</h3>
            <p className="pn-text">{d.note.text}</p>
            {d.note.rows.map((r) => (
              <div key={r.label} className="pn-row">
                <span>{r.label}</span>
                <span>{r.amount}</span>
              </div>
            ))}
            <div className="pn-row is-total">
              <span>قیمت نهایی</span>
              <span>{d.note.total} میلیارد تومان</span>
            </div>
            <p className="pn-unit">
              همهٔ اعداد میلیارد تومان است؛ نسخهٔ کاغذی همین برگه را در جلسهٔ بازدید همراه شما می‌آوریم.
            </p>
          </div>
        </div>
      </section>

      <section className="u-container sec-tight" style={{ paddingBottom: 64 }}>
        <VisitBooking listingTitle={l.title} />
      </section>
    </article>
  );
}

/* ---------- فرم هماهنگی بازدید + رزروهای من ---------- */

export function VisitBooking({ listingTitle }: { listingTitle: string }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState<string>(visitSlots[0]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);
  const [minDate, setMinDate] = useState("");
  const { items, add, remove, ready } = useDemoList("haft.visits");

  useEffect(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    setMinDate(d.toISOString().slice(0, 10));
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "نام را کامل بنویسید.";
    const p = normDigits(phone).replace(/[\s-]/g, "");
    if (!/^09\d{9}$/.test(p)) errs.phone = "موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود.";
    if (!date) errs.date = "تاریخ بازدید را انتخاب کنید.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const entry = add({ code: makeCode("HA"), listing: listingTitle, date, slot, name: name.trim() });
    setCode(entry.code);
  };

  return (
    <div className="visit-wrap">
      <h2>هماهنگی بازدید</h2>
      <p className="lead" style={{ marginTop: 4 }}>
        تاریخ و ساعت پیشنهادی را انتخاب کنید؛ حداکثر تا یک روز کاری زمان را تأیید می‌کنیم.
      </p>
      <div className="visit-grid" style={{ marginTop: 20 }}>
        <div>
          {code ? (
            <div className="ok-note" role="status">
              <p>
                درخواست بازدید ثبت شد — کد پیگیری: <b>{code}</b>
              </p>
              <p className="ok-sub">
                {listingTitle} — {toFaDigits(date)}، بازهٔ {slot}. برای تغییر زمان، با یکی از دو دفتر تماس بگیرید.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <div className="form-grid">
                <Field label="نام" error={errors.name} required>
                  <input
                    className="u-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                  />
                </Field>
                <Field label="موبایل" error={errors.phone} required>
                  <input
                    className="u-input"
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09123456789"
                    autoComplete="tel"
                  />
                </Field>
                <Field label="تاریخ بازدید" error={errors.date} required>
                  <input
                    className="u-input"
                    type="date"
                    min={minDate || undefined}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </Field>
                <Field label="بازهٔ ساعت">
                  <select className="u-select" value={slot} onChange={(e) => setSlot(e.target.value)}>
                    {visitSlots.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <button type="submit" className="btn btn-solid">
                ثبت درخواست بازدید
              </button>
              <p className="form-hint">
                این فرم نمایشی است؛ بازدید واقعی هماهنگ نمی‌شود و داده فقط در همین مرورگر ذخیره می‌ماند.
              </p>
            </form>
          )}
        </div>
        <div>
          <h3>رزروهای من</h3>
          <p className="form-hint" style={{ marginTop: 2 }}>
            بازدیدهای ثبت‌شدهٔ شما در همین مرورگر.
          </p>
          <div className="visits-list" style={{ marginTop: 12 }} aria-live="polite">
            {ready && items.length === 0 ? (
              <p className="form-hint" style={{ padding: "14px 0" }}>
                هنوز بازدیدی ثبت نکرده‌اید.
              </p>
            ) : null}
            {items.map((v) => (
              <div key={v.id} className="visit-item">
                <span className="vi-code">{v.code}</span>
                <span className="vi-info">
                  <b>{String(v.listing ?? "")}</b>
                  <br />
                  {toFaDigits(String(v.date ?? ""))} — بازهٔ {String(v.slot ?? "")}
                </span>
                <button
                  type="button"
                  className="vi-remove"
                  aria-label={`حذف رزرو ${v.code}`}
                  onClick={() => remove(v.id)}
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- محاسبه‌گر اقساط + چارت SVG ---------- */

const CALC_RATE = 23; // درصد سالانه — فرض نمایشی

export function MortgageCalc() {
  const [amount, setAmount] = useState(5); // میلیارد تومان
  const [years, setYears] = useState(15);

  const data = useMemo(() => {
    const r = CALC_RATE / 100 / 12;
    const n = years * 12;
    const principal = amount * 1e9;
    const pow = Math.pow(1 + r, n);
    const monthly = (principal * r * pow) / (pow - 1);
    const total = monthly * n;
    const interest = total - principal;
    const W = 560;
    const H = 230;
    const top = 16;
    const bottom = 30;
    const plotH = H - top - bottom;
    const points: string[] = [];
    for (let k = 0; k <= years; k++) {
      const p = Math.pow(1 + r, 12 * k);
      const bal = Math.max(0, principal * p - monthly * ((p - 1) / r));
      const x = 10 + (k / years) * (W - 20);
      const y = top + (1 - bal / principal) * plotH;
      points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return { monthly, total, interest, points, top, plotH, W, H };
  }, [amount, years]);

  const amountLabel = toFaDigits(amount.toFixed(1).replace(/\.0$/, "").replace(".", "٫"));
  const tickStep = years > 10 ? 5 : 1;
  const ticks: number[] = [];
  for (let k = 0; k <= years; k += tickStep) ticks.push(k);

  return (
    <div className="calc-grid">
      <div className="calc-controls">
        <Field label={`مبلغ وام — ${amountLabel} میلیارد تومان`}>
          <div className="range-row">
            <input
              type="range"
              min={1}
              max={30}
              step={0.5}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              aria-label="مبلغ وام به میلیارد تومان"
            />
            <span className="range-value">{amountLabel}</span>
          </div>
        </Field>
        <Field label="مدت بازپرداخت">
          <select className="u-select" value={years} onChange={(e) => setYears(Number(e.target.value))}>
            {[5, 10, 15, 20, 25].map((y) => (
              <option key={y} value={y}>
                {faNum(y)} سال
              </option>
            ))}
          </select>
        </Field>
        <p className="form-hint">
          نرخ سود این محاسبه ثابت {faNum(CALC_RATE)}٪ سالانه فرض شده و تغییر نمی‌کند.
        </p>
      </div>

      <div>
        <dl className="calc-stats">
          <div className="stat-mini is-key">
            <dt>قسط ماهانه</dt>
            <dd>{mOf(data.monthly)} میلیون تومان</dd>
          </div>
          <div className="stat-mini">
            <dt>مجموع سود</dt>
            <dd>{bOf(data.interest)} میلیارد تومان</dd>
          </div>
          <div className="stat-mini">
            <dt>مجموع بازپرداخت</dt>
            <dd>{bOf(data.total)} میلیارد تومان</dd>
          </div>
        </dl>
        <div className="calc-chart">
          <svg
            viewBox={`0 0 ${data.W} ${data.H}`}
            role="img"
            aria-label="نمودار کاهش ماندهٔ بدهی وام از ابتدا تا پایان دورهٔ بازپرداخت"
          >
            {[0.25, 0.5, 0.75].map((f) => (
              <line
                key={f}
                x1="10"
                x2={data.W - 10}
                y1={data.top + f * data.plotH}
                y2={data.top + f * data.plotH}
                stroke="var(--line)"
              />
            ))}
            <line
              x1="10"
              x2={data.W - 10}
              y1={data.top + data.plotH}
              y2={data.top + data.plotH}
              stroke="var(--line-strong)"
            />
            <polygon
              points={`10,${data.top + data.plotH} ${data.points.join(" ")} ${data.W - 10},${data.top + data.plotH}`}
              fill="var(--accent)"
              fillOpacity="0.1"
            />
            <polyline
              points={data.points.join(" ")}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {ticks.map((k) => (
              <text
                key={k}
                x={10 + (k / years) * (data.W - 20)}
                y={data.H - 8}
                textAnchor="middle"
                fontSize="11"
                fill="var(--muted)"
              >
                {toFaDigits(String(k))}
              </text>
            ))}
            <text x="10" y="11" fontSize="11" fill="var(--muted)">
              ماندهٔ وام
            </text>
          </svg>
          <p className="chart-cap">
            ماندهٔ بدهی در پایان هر سال (اعداد محور افقی: سال) — با نرخ فرضی {faNum(CALC_RATE)}٪.
          </p>
        </div>
        <div className="ok-note" style={{ marginTop: 14 }}>
          <p>
            فرض است — این عدد قرارداد نیست. نرخ واقعی و سقف وام به نوع تسهیلات، سابقهٔ شغلی و بانک بستگی دارد؛
            برای برآورد دقیق با کارشناس ما جلسه بگذارید.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------- کارت دفتر (صفحهٔ تماس) ---------- */

export function OfficeCard({ o }: { o: Office }) {
  return (
    <div className="office">
      <h3>{o.name}</h3>
      <p className="off-area">{o.area}</p>
      <dl className="contact-info">
        <dt>
          <MapPin size={13} aria-hidden="true" /> نشانی
        </dt>
        <dd>{o.address}</dd>
        <dt>
          <Phone size={13} aria-hidden="true" /> تلفن
        </dt>
        <dd dir="ltr" style={{ textAlign: "start" }}>
          {o.phone}
        </dd>
        <dt>
          <Clock size={13} aria-hidden="true" /> ساعات کاری
        </dt>
        <dd>{o.hours}</dd>
        <dt>مدیر شعبه</dt>
        <dd>{o.manager}</dd>
      </dl>
    </div>
  );
}

/* ---------- فرم تماس ---------- */

type Lead = { code: string; at: string };

export function ContactForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState<string>(formTopics[0]);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);
  const [leads, setLeads] = useLocalStorage<Lead[]>("haft.leads", []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "نام را کامل بنویسید.";
    const p = normDigits(phone).replace(/[\s-]/g, "");
    if (!/^09\d{9}$/.test(p)) errs.phone = "موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود.";
    if (message.trim().length < 10) errs.message = "دو جملهٔ کوتاه دربارهٔ نیازتان بنویسید.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("HA");
    setLeads([{ code: c, at: new Date().toISOString() }, ...leads]);
    setCode(c);
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>
          پیام شما ثبت شد — کد پیگیری: <b>{code}</b>
        </p>
        <p className="ok-sub">
          حداکثر یک روز کاری بعد تماس می‌گیریم. اگر فوری است، تلفن دفتر الهیه یا سعادت‌آباد سریع‌تر است.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="form-grid">
        <Field label="نام" error={errors.name} required>
          <input
            className="u-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
          />
        </Field>
        <Field label="موبایل" error={errors.phone} required>
          <input
            className="u-input"
            type="tel"
            dir="ltr"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="09123456789"
            autoComplete="tel"
          />
        </Field>
      </div>
      <Field label="موضوع">
        <select className="u-select" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {formTopics.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </Field>
      <Field label="دربارهٔ نیاز شما" error={errors.message} required>
        <textarea
          className="u-textarea"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="مثال: دنبال آپارتمان دوخوابه در سعادت‌آباد تا ۲۰ میلیارد با پارکینگ هستم."
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        ارسال پیام
      </button>
      <p className="form-hint">
        این فرم نمایشی است؛ پیام واقعی ارسال نمی‌شود و داده فقط در همین مرورگر ذخیره می‌ماند.
      </p>
    </form>
  );
}
