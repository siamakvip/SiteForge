"use client";

/* Site-specific components for گالری خودرو آریان (client island).
 * سبک برگه‌تست: جدول‌های فنی، اعداد مونو، نقطه‌های وضعیت. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { DemoFooter, Field, Lightbox, Modal, Reveal, cn } from "@/lib/ui";
import { faNum, makeCode, toFaDigits, useDemoList } from "@/lib/demo";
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
  type Car,
  type CarDetail as CarDetailData,
  type SortId,
  type TradeResult,
} from "./content";

/* ---------- helpers ---------- */

function toEnDigits(s: string): string {
  return s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
}

function todayISO(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

function mln(n: number): string {
  return faNum(Math.round(n / 1000000)) + " میلیون تومان";
}

function faDate(iso: string): string {
  try {
    return new Date(iso + "T00:00:00").toLocaleDateString("fa-IR");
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
        <Link href="/arian-motors/" className="brand">
          <span className="mark" aria-hidden="true" />
          گالری آریان
          <small>خودروهای دست‌دوم و وارداتی</small>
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
              aria-current={active(n.href) ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {n.label}
            </Link>
          ))}
          <Link href="/arian-motors/contact/" className="nav-cta" onClick={() => setOpen(false)}>
            رزرو تست‌درایو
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
          <p className="foot-title">خدمات</p>
          <Link href="/arian-motors/khadamat/">کارشناسی و بیمه</Link>
          <Link href="/arian-motors/khadamat/">واردات سفارشی</Link>
          <Link href="/arian-motors/trade/">معاوضه و ارزیابی</Link>
          <Link href="/arian-motors/contact/">رزرو تست‌درایو</Link>
        </div>
        <div>
          <p className="foot-title">تماس</p>
          <a href={`tel:${toEnDigits(contact.phone).replace(/[^\d]/g, "")}`} dir="ltr" style={{ textAlign: "start" }}>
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
          <Link className="btn btn-solid" href="/arian-motors/inventory/">
            دیدن موجودی
          </Link>
          <Link className="btn btn-line" href="/arian-motors/contact/">
            رزرو تست‌درایو
          </Link>
        </div>
      </div>
      <figure className="hero-figure">
        <img src={hero.image.src} alt={hero.image.alt} width={1344} height={768} />
        <figcaption>
          <span>{hero.image.caption}</span>
          <span>گزارش ۱۸۰ نقطه ضمیمه</span>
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
          {car.status !== "موجود" ? <span className="badge">{car.status}</span> : null}
        </div>
        <p className="car-blurb">
          {car.segment} — {car.blurb}
        </p>
        <div className="chips">
          <span className="chip">
            مدل <span className="mono">{toFaDigits(car.year)}</span>
          </span>
          <span className="chip">
            کارکرد <span className="mono">{faNum(car.km)} کیلومتر</span>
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
        <b>{mln(car.price)}</b>
        <span>قیمت درج‌شده</span>
      </div>
      {showCompare && onToggle ? (
        <label className="car-cmp">
          <input
            type="checkbox"
            checked={selected}
            disabled={disableToggle && !selected}
            onChange={() => onToggle(car.id)}
          />
          مقایسه
        </label>
      ) : null}
    </div>
  );
}

/* ---------- compare ---------- */

function compareRows(c: Car): Array<[string, string]> {
  return [
    ["سال مدل", toFaDigits(c.year)],
    ["کارکرد", faNum(c.km) + " کیلومتر"],
    ["قیمت درج‌شده", mln(c.price)],
    ["سوخت", c.fuel],
    ["گیربکس", c.gearbox],
    ["رنگ", c.color],
    ["پیشرانه", c.engine],
    ["مصرف ترکیبی", c.consumption],
  ];
}

function CompareTable({ a, b }: { a: Car; b: Car }) {
  const rowsA = compareRows(a);
  const rowsB = compareRows(b);
  return (
    <table className="cmp-table">
      <thead>
        <tr>
          <th scope="col">ویژگی</th>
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

/* ---------- inventory: فیلتر چندبعدی + مقایسه ---------- */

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
      <div className="filters" role="group" aria-label="فیلتر موجودی">
        <div>
          <label className="field-label" htmlFor="f-brand">برند</label>
          <select id="f-brand" className="u-select" value={brandF} onChange={(e) => setBrandF(e.target.value)}>
            <option value="all">همهٔ برندها</option>
            {brands.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="f-year">سال مدل</label>
          <select id="f-year" className="u-select" value={yearF} onChange={(e) => setYearF(e.target.value)}>
            <option value="all">همهٔ سال‌ها</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>{toFaDigits(y)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="f-km">بازهٔ کارکرد</label>
          <select id="f-km" className="u-select" value={kmF} onChange={(e) => setKmF(e.target.value)}>
            {kmRanges.map((r) => (
              <option key={r.id} value={r.id}>{r.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="f-price">بازهٔ قیمت</label>
          <select id="f-price" className="u-select" value={priceF} onChange={(e) => setPriceF(e.target.value)}>
            {priceRanges.map((r) => (
              <option key={r.id} value={r.id}>{r.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="f-sort">مرتب‌سازی</label>
          <select id="f-sort" className="u-select" value={sort} onChange={(e) => setSort(e.target.value as SortId)}>
            {sortOptions.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="counter-row">
        <p className="counter" aria-live="polite">
          <b>{faNum(list.length)}</b> خودرو در نتیجهٔ فیلتر، از {faNum(cars.length)} خودروی موجود
        </p>
        {isFiltering ? (
          <button type="button" className="btn btn-line" style={{ padding: "7px 16px", fontSize: 13 }} onClick={reset}>
            پاک‌کردن فیلترها
          </button>
        ) : null}
      </div>

      <div>
        {list.length === 0 ? (
          <div className="empty-state">
            <p>خودرویی با این فیلترها روی تخت‌ها نیست. فیلترها را بازتر کنید، یا مدل موردنظر را در صفحهٔ معاوضه ثبت کنید تا برایتان جست‌وجو کنیم.</p>
            <button type="button" className="btn btn-line" onClick={reset}>
              نمایش همهٔ موجودی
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
        <div className="cmp-bar" aria-label="نوار مقایسه">
          <div className="u-container cmp-bar-in">
            {picked.map((c) => (
              <span className="picked" key={c.id}>{c.name}</span>
            ))}
            {sel.length < 2 ? (
              <span className="hint">یک خودروی دیگر برای مقایسه انتخاب کنید.</span>
            ) : (
              <span className="hint">دو خودرو انتخاب شده است.</span>
            )}
            <button type="button" disabled={sel.length !== 2} onClick={() => setCmpOpen(true)}>
              مقایسهٔ دو خودرو
            </button>
            <button type="button" onClick={() => setSel([])}>
              پاک‌کردن انتخاب
            </button>
          </div>
        </div>
      ) : null}

      <Modal open={cmpOpen} onClose={() => setCmpOpen(false)} title="مقایسهٔ دو خودرو">
        {cmpA && cmpB ? (
          <>
            <CompareTable a={cmpA} b={cmpB} />
            <div style={{ display: "flex", gap: 12, marginTop: 18, flexWrap: "wrap" }}>
              {cmpA.href ? (
                <Link className="btn btn-line" href={cmpA.href}>برگهٔ تست {cmpA.name}</Link>
              ) : null}
              {cmpB.href ? (
                <Link className="btn btn-line" href={cmpB.href}>برگهٔ تست {cmpB.name}</Link>
              ) : null}
            </div>
          </>
        ) : null}
      </Modal>
    </div>
  );
}

/* ---------- برگهٔ تست خودرو ---------- */

export function CarDetail({ d }: { d: CarDetailData }) {
  return (
    <article>
      <div className="u-container detail-head">
        <Link className="backlink" href="/arian-motors/inventory/">
          بازگشت به موجودی
        </Link>
        <h1 style={{ marginTop: 10 }}>{d.name}</h1>
        <p className="lead" style={{ marginTop: 10 }}>{d.tagline}</p>
        <div className="price-strip">
          <b>{mln(d.price)}</b>
          <span>قیمت درج‌شده — کارشناسی و انتقال داخل همین عدد</span>
          {d.status !== "موجود" ? <span className="badge">{d.status}</span> : null}
        </div>
        <div className="hero-actions">
          <Link className="btn btn-solid" href="/arian-motors/contact/">
            رزرو تست‌درایو
          </Link>
          <a className="btn btn-line" href="#checkpoints">
            چک‌پوینت‌های کلیدی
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
            <h2>مشخصات فنی</h2>
            <p className="sec-note">همهٔ موارد زیر از گزارش کارشناسی مستقل گالری استخراج شده است.</p>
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
            <h2>چک‌پوینت‌های کلیدی</h2>
            <p className="sec-note">۱۲ مورد کلیدی از ۱۸۰ چک‌پوینت؛ گزارش کامل در گالری قابل مطالعه است.</p>
            <div className="ck-legend">
              <span>
                <span className="dot dot-pass" style={{ background: "var(--ok)", borderColor: "var(--ok)" }} aria-hidden="true" />
                تأیید
              </span>
              <span>
                <span className="dot dot-warn" style={{ background: "var(--warn)", borderColor: "var(--warn)" }} aria-hidden="true" />
                نیازمند توجه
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
              جمع‌بندی ۱۸۰ نقطه: <b>{faNum(d.ckptSummary.pass)}</b> تأیید کامل، <b>{faNum(d.ckptSummary.warn)}</b> نیازمند توجه — بدون مورد قطع‌کننده.
            </p>
          </div>
        </div>
      </section>

      <section className="u-container">
        <h2>سابقهٔ سرویس</h2>
        <p className="sec-note">دفترچهٔ سرویس از روز اول ثبت شده است.</p>
        <table className="svc-table">
          <thead>
            <tr>
              <th scope="col">تاریخ</th>
              <th scope="col">کیلومتر</th>
              <th scope="col">شرح سرویس</th>
              <th scope="col">محل اجرا</th>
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
        <h2>گالری تصاویر</h2>
        <p className="sec-note">برای بزرگ‌نمایی روی هر تصویر بزنید.</p>
        <Lightbox photos={d.gallery} />
      </section>

      <section className="cta-band">
        <div className="u-container cta-in">
          <div>
            <h2>این خودرو را حضوری ببینید</h2>
            <p>تست‌درایو جادهٔ مخصوص با هماهنگی دفتر؛ برگهٔ تست کامل هم در گالری قابل مطالعه است.</p>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link className="btn btn-solid" href="/arian-motors/contact/">
              رزرو تست‌درایو
            </Link>
            <Link className="btn btn-line" href="/arian-motors/inventory/">
              خودروهای دیگر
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
  const [year, setYear] = useState("1404");
  const [km, setKm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<TradeResult | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!model) errs.model = "مدل خودرو را انتخاب کنید.";
    const kmNum = Number(toEnDigits(km).replace(/[^\d]/g, ""));
    if (!kmNum || kmNum < 500 || kmNum > 400000) {
      errs.km = "کارکرد را بین ۵۰۰ تا ۴۰۰٬۰۰۰ کیلومتر وارد کنید.";
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setResult(estimateTrade(model, Number(year), kmNum));
  };

  return (
    <div className="trade-grid">
      <form onSubmit={submit} noValidate className="panel">
        <Field label="مدل خودرو" error={errors.model} required>
          <select className="u-select" value={model} onChange={(e) => setModel(e.target.value)}>
            <option value="">انتخاب کنید</option>
            {cars.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </Field>
        <Field label="سال مدل" required>
          <select className="u-select" value={year} onChange={(e) => setYear(e.target.value)}>
            {tradeYears.map((y) => (
              <option key={y} value={String(y)}>{toFaDigits(y)}</option>
            ))}
          </select>
        </Field>
        <Field label="کارکرد (کیلومتر)" error={errors.km} required>
          <input
            className="u-input mono"
            inputMode="numeric"
            placeholder="مثلاً ۴۵۰۰۰"
            value={km}
            onChange={(e) => setKm(e.target.value)}
          />
        </Field>
        <button type="submit" className="btn btn-solid">
          محاسبهٔ بازهٔ معاوضه
        </button>
        <p className="fine-print">{tradeNote}</p>
      </form>

      <div>
        {result ? (
          <div className="panel" role="status">
            <h2>بازهٔ پذیرش پیشنهادی</h2>
            <div className="est-range">
              <b>{mln(result.low)}</b>
              <span>تا</span>
              <b>{mln(result.high)}</b>
            </div>
            <div className="est-lines">
              <div>
                <span>مبنای بازار امروز</span>
                <span>{mln(result.base)}</span>
              </div>
              <div>
                <span>تعدیل سال مدل</span>
                <span>{result.yearDropPct > 0 ? "−" + faNum(result.yearDropPct) + "٪" : "بدون کسر"}</span>
              </div>
              <div>
                <span>تعدیل کارکرد</span>
                <span>
                  {result.kmAdjPct === 0
                    ? "بدون تعدیل"
                    : result.kmAdjPct > 0
                      ? "+" + faNum(result.kmAdjPct) + "٪ (کارکرد پایین)"
                      : "−" + faNum(Math.abs(result.kmAdjPct)) + "٪ (کارکرد بالا)"}
                </span>
              </div>
            </div>
            <p className="fine-print" style={{ marginTop: 14 }}>
              بازهٔ پذیرش یعنی مبلغی که گالری برای خرید نقدی یا کسر از قیمت خودروی جدید پیشنهاد می‌دهد.
            </p>
            <Link className="btn btn-line" href="/arian-motors/contact/" style={{ marginTop: 16 }}>
              ثبت وقت ارزیابی حضوری
            </Link>
          </div>
        ) : (
          <div className="panel">
            <h2>چطور تخمین می‌زنیم</h2>
            <p style={{ marginTop: 10, color: "var(--muted)", fontSize: 14.5 }}>
              مبنای هر مدل، قیمت بازار امروز است. بر اساس سال مدل و کارکرد، با جدول داخلی گالری تعدیل
              می‌شود؛ خروجی یک بازه است، نه عدد تک‌رقمی. عوامل رنگ، سند و وضعیت بدنه در ارزیابی حضوری
              لحاظ می‌شوند.
            </p>
            <p className="fine-print" style={{ marginTop: 14 }}>
              جدول تعدیل‌ها مکتوب است و در دفتر گالری قابل دیدن؛ هیچ هزینهٔ پنهانی در کار نیست.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- رزرو تست‌درایو ---------- */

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
    if (name.trim().length < 3) errs.name = "نام و نام خانوادگی را کامل بنویسید.";
    const ph = toEnDigits(phone).replace(/[^\d]/g, "");
    if (!/^09\d{9}$/.test(ph)) errs.phone = "شمارهٔ موبایل را با فرمت ۰۹۱۲… وارد کنید.";
    if (!car) errs.car = "خودروی موردنظر را انتخاب کنید.";
    if (!date) errs.date = "تاریخ را انتخاب کنید.";
    else if (date < todayISO() || date > todayISO(21)) errs.date = "تاریخ باید در بازهٔ سه هفتهٔ آینده باشد.";
    if (!time) errs.time = "ساعت را انتخاب کنید.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const code = makeCode("AR");
    drives.add({ name: name.trim(), phone: ph, car, date, time, code });
    setLast({ code, phone: ph });
  };

  return (
    <div>
      {last ? (
        <div className="ok-note" role="status" style={{ marginBottom: 20 }}>
          <p>
            رزرو تست‌درایو ثبت شد. کد پیگیری: <b>{last.code}</b>
          </p>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 6 }}>
            هماهنگی نهایی با تماس تلفنی روی شمارهٔ ثبت‌شده تأیید می‌شود. رزروها تا سه هفتهٔ آینده قابل ثبت‌اند.
          </p>
        </div>
      ) : null}

      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <Field label="نام و نام خانوادگی" error={errors.name} required>
            <input className="u-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </Field>
          <Field label="موبایل" error={errors.phone} required>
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
        <Field label="خودرو" error={errors.car} required>
          <select className="u-select" value={car} onChange={(e) => setCar(e.target.value)}>
            <option value="">انتخاب کنید</option>
            {cars
              .filter((c) => c.status === "موجود")
              .map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name} — مدل {toFaDigits(c.year)}
                </option>
              ))}
          </select>
        </Field>
        <div className="form-grid">
          <Field label="تاریخ" error={errors.date} required>
            <input ref={dateRef} className="u-input mono" type="date" dir="ltr" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="ساعت" error={errors.time} required>
            <select className="u-select" value={time} onChange={(e) => setTime(e.target.value)}>
              <option value="">انتخاب کنید</option>
              {driveSlots.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </Field>
        </div>
        <button type="submit" className="btn btn-solid">
          ثبت رزرو تست‌درایو
        </button>
        <p className="fine-print">
          این فرم نمایشی است؛ رزرو در مرورگر شما ذخیره می‌شود و تماس واقعی انجام نمی‌گیرد.
        </p>
      </form>

      {drives.ready && drives.items.length > 0 ? (
        <div className="drive-list">
          <h3 style={{ margin: "18px 0 4px" }}>رزروهای ثبت‌شده در این مرورگر</h3>
          {drives.items.map((it) => {
            const rec = it as { car?: string; date?: string; time?: string; name?: string };
            return (
              <div className="drive-row" key={it.id}>
                <span className="code">{it.code}</span>
                <span className="meta">
                  <b>{rec.car ?? "—"}</b> — {rec.date ? faDate(rec.date) : "—"}، ساعت {rec.time ?? "—"} به نام {rec.name ?? "—"}
                </span>
                <button type="button" onClick={() => drives.remove(it.id)}>
                  حذف رزرو
                </button>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/* ---------- SVG خطی خودرو (خدمات) ---------- */

export function CarSvg() {
  return (
    <svg className="car-svg" viewBox="0 0 640 300" fill="none" role="img" aria-label="نمای خطی خودرو روی تخت کارشناسی">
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
