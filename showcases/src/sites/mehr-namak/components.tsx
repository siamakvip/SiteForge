"use client";

/* کامپوننت‌های تعاملی رستوران مِهر و نمک (client island). */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu as MenuIcon, X } from "lucide-react";
import { DemoFooter, Field, Tabs, cn } from "@/lib/ui";
import { makeCode, toFaDigits, toman, useDemoList, type DemoEntry } from "@/lib/demo";
import {
  brand,
  branches,
  dishes,
  menuCats,
  menuNote,
  nav,
  saturdayDish,
  contact,
  type Branch,
  type Dish,
} from "./content";

/* ---------- ابزارهای کوچک ---------- */

const EN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
function faToEn(s: string): string {
  return s.replace(/[۰-۹]/g, (d) => String(EN_DIGITS.indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

function hashStr(s: string): number {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
  return h;
}

function slotMinutes(slot: string): number {
  const [h, m] = faToEn(slot).split(":").map(Number);
  return h * 60 + (m || 0);
}

function normalizeFa(s: string): string {
  return s.replace(/[ي]/g, "ی").replace(/[ك]/g, "ک").replace(/\u200c/g, " ").toLowerCase().trim();
}

function faDate(iso: string): string {
  try {
    return new Date(`${iso}T12:00:00`).toLocaleDateString("fa-IR", { year: "numeric", month: "long", day: "numeric" });
  } catch {
    return toFaDigits(iso);
  }
}

/* ---------- نوار بالا ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const path = pathname?.endsWith("/") ? pathname : `${pathname}/`;

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/mehr-namak/" className="brand" aria-current={path === "/mehr-namak/" ? "page" : undefined}>
          مِهر<b> و </b>نمک
        </Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-controls="mehrn-nav"
          aria-label="باز و بسته کردن فهرست"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <MenuIcon size={18} aria-hidden="true" />}
        </button>
        <nav id="mehrn-nav" className={cn("nav-links", open && "open")} aria-label="فهرست اصلی">
          {nav.map((n) => {
            const current = path === n.href || path.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href} aria-current={current ? "page" : undefined} onClick={() => setOpen(false)}>
                {n.label}
              </Link>
            );
          })}
          <Link href="/mehr-namak/reserve/" className="nav-cta" onClick={() => setOpen(false)}>
            رزرو میز
          </Link>
        </nav>
      </div>
    </header>
  );
}

/* ---------- پابرگ ---------- */

export function SiteFooter() {
  return (
    <footer>
      <div className="u-container foot-grid">
        <div>
          <p className="foot-title">{brand.name}</p>
          <p style={{ color: "var(--muted)", fontSize: 14, maxWidth: "34ch" }}>{brand.tagline}</p>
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
          <p className="foot-title">شعب</p>
          {branches.map((b) => (
            <a key={b.id} href={`tel:${b.phoneTel}`}>
              {b.name} — {b.phoneDisplay}
            </a>
          ))}
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
        </div>
      </div>
    </footer>
  );
}

/* ---------- ردیف غذا با خط‌چین ---------- */

export function DishRow({ d, showCat = false }: { d: Dish; showCat?: boolean }) {
  return (
    <div className="mi">
      <div className="mi-line">
        <span className="mi-name">
          {d.href ? <Link href={d.href}>{d.name}</Link> : d.name}
        </span>
        <span className="mi-dots" aria-hidden="true" />
        <span className="mi-price">{toman(d.price)}</span>
      </div>
      <div className="mi-sub">
        {showCat ? <span className="mi-cat">{d.cat}</span> : null}
        <span className="mi-desc">{d.desc}</span>
        {d.badge ? (
          <span className={cn("badge", d.badge === "تند" ? "badge-hot" : "badge-nut")}>{d.badge}</span>
        ) : null}
        {d.href ? (
          <Link className="mi-link" href={d.href}>
            قصهٔ این غذا
          </Link>
        ) : null}
      </div>
    </div>
  );
}

function DishCols({ list, showCat = false, flat = false }: { list: Dish[]; showCat?: boolean; flat?: boolean }) {
  return (
    <div className={cn("menu-cols", flat && "menu-cols-flat")}>
      {list.map((d) => (
        <DishRow key={d.id} d={d} showCat={showCat} />
      ))}
    </div>
  );
}

/* ---------- تختهٔ منو: جست‌وجوی زنده + تب‌ها ---------- */

export function MenuBoard() {
  const [q, setQ] = useState("");
  const query = normalizeFa(q);
  const searching = query.length > 0;
  const results = searching
    ? dishes.filter((d) => normalizeFa(d.name).includes(query) || normalizeFa(d.desc).includes(query))
    : [];

  const tabs = menuCats.map((cat) => ({
    id: cat,
    label: cat,
    content: <DishCols list={dishes.filter((d) => d.cat === cat)} />,
  }));

  return (
    <div>
      <div className="menu-tools">
        <label className="search-wrap">
          <span className="search-label">جست‌وجو در منو</span>
          <input
            className="u-input menu-search"
            type="search"
            placeholder="مثلاً کباب، زعفران، دوغ"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <p className="menu-legend">
          <span>نشان‌ها:</span>
          <span className="badge badge-hot">تند</span>
          <span className="badge badge-nut">آجیل</span>
        </p>
      </div>

      {searching ? (
        <div aria-live="polite">
          <p className="menu-count">
            {results.length > 0
              ? `${toFaDigits(results.length)} غذا با «${q.trim()}» پیدا شد`
              : `هیچ غذایی با «${q.trim()}» پیدا نشد`}
          </p>
          {results.length > 0 ? (
            <DishCols list={results} showCat flat />
          ) : (
            <div className="notfound">
              <h3>یافت نشد</h3>
              <p>
                چیزی با این نام در منو نداریم. «کباب» یا «زعفران» را امتحان کنید، یا همین‌طور ورق بزنید؛ منو کوتاه است.
              </p>
            </div>
          )}
        </div>
      ) : (
        <Tabs
          items={tabs}
          label="دسته‌های منو"
          listClass="menu-tabs"
          tabClass="menu-tab"
          activeClass="menu-tab-active"
          panelClass="menu-panel"
        />
      )}

      <p className="menu-footnote">{menuNote}</p>
    </div>
  );
}

/* ---------- نشان باز بودن شعبه (محاسبه از ساعت دستگاه) ---------- */

type BadgeState = "unknown" | "open" | "closed";

export function BranchStatus({ b }: { b: Branch }) {
  const [state, setState] = useState<BadgeState>("unknown");

  useEffect(() => {
    const check = () => {
      const now = new Date();
      const day = now.getDay();
      const mins = now.getHours() * 60 + now.getMinutes();
      const rule = b.hours.find((r) => r.days.includes(day));
      setState(rule && mins >= rule.open && mins < rule.close ? "open" : "closed");
    };
    check();
    const t = setInterval(check, 60000);
    return () => clearInterval(t);
  }, [b]);

  return (
    <p className={cn("b-badge", state === "open" && "is-open", state === "closed" && "is-closed")}>
      {state === "unknown" ? "وضعیت امروز" : state === "open" ? "الان باز است" : "بسته است"}
    </p>
  );
}

/* ---------- تب شعب ---------- */

function BranchPanel({ b }: { b: Branch }) {
  return (
    <div className="b-panel">
      <div className="b-col">
        <div className="b-head">
          <h3>{b.name}</h3>
          <span className="b-area">{b.area}</span>
        </div>
        <p className="b-blurb">{b.blurb}</p>
        <BranchStatus b={b} />
        <p className="b-status-note">این وضعیت از ساعت دستگاه شما خوانده می‌شود و هر دقیقه به‌روز می‌شود.</p>
        <p className="b-addr">
          <span className="b-label">نشانی</span>
          {b.address}
        </p>
        <p className="b-feats">{b.features}</p>
        <Link className="btn btn-line" href="/mehr-namak/reserve/">
          رزرو میز در این شعبه
        </Link>
      </div>
      <div className="b-col">
        <table className="b-hours">
          <tbody>
            {b.hours.map((r) => (
              <tr key={r.label}>
                <td>{r.label}</td>
                <td>{r.span}</td>
              </tr>
            ))}
            <tr>
              <td>ظرفیت</td>
              <td>{b.capacity}</td>
            </tr>
          </tbody>
        </table>
        <p className="b-phone">
          <span className="b-label">تلفن</span>
          <a href={`tel:${b.phoneTel}`} dir="ltr">
            {b.phoneDisplay}
          </a>
        </p>
      </div>
    </div>
  );
}

export function BranchTabs() {
  const tabs = branches.map((b) => ({
    id: b.id,
    label: b.name,
    content: <BranchPanel b={b} />,
  }));
  return <Tabs items={tabs} label="انتخاب شعبه" listClass="b-tabs" tabClass="b-tab" activeClass="b-tab-active" panelClass="b-panelwrap" />;
}

/* ---------- رزرو میز + رزروهای من (یک state مشترک) ---------- */

const partyOptions = [2, 3, 4, 5, 6, 7, 8];

function BookingsList({ items, remove }: { items: DemoEntry[]; remove: (id: string) => void }) {
  return (
    <aside className="my-bookings">
      <h3>رزروهای من</h3>
      {items.length === 0 ? (
        <p className="muted">
          هنوز رزروی ثبت نکرده‌اید. کد رزرو پس از ثبت فرم همین‌جا می‌نشیند و تا هر وقت که بخواهید قابل لغو است.
        </p>
      ) : (
        <ul className="bk-list">
          {items.map((bk) => (
            <li key={bk.id} className="bk">
              <span className="bk-code">{bk.code}</span>
              <span>{String(bk.branch)}</span>
              <span>
                {faDate(String(bk.date))} — ساعت {String(bk.slot)}
              </span>
              <span>{toFaDigits(Number(bk.party))} نفر</span>
              <button
                type="button"
                className="bk-cancel"
                aria-label={`لغو رزرو با کد ${bk.code}`}
                onClick={() => remove(bk.id)}
              >
                لغو رزرو
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

export function ReserveBox() {
  const { items, add, remove } = useDemoList("mehrn.bookings");
  const [branchId, setBranchId] = useState(branches[0].id);
  const branch = branches.find((b) => b.id === branchId) ?? branches[0];
  const [date, setDate] = useState("");
  const [todayISO, setTodayISO] = useState("");
  const [slot, setSlot] = useState<string | null>(null);
  const [party, setParty] = useState(2);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    const d = new Date();
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    setTodayISO(iso);
    setDate(iso);
  }, []);

  const isFull = (s: string) => date !== "" && hashStr(`${date}|${branch.id}|${s}`) % 5 === 0;
  const isPast = (s: string) => todayISO !== "" && date === todayISO && slotMinutes(s) <= new Date().getHours() * 60 + new Date().getMinutes();

  const changeBranch = (id: string) => {
    setBranchId(id);
    setSlot(null);
  };
  const changeDate = (v: string) => {
    setDate(v);
    setSlot(null);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!date) errs.date = "روز را انتخاب کنید.";
    if (!slot) errs.slot = "یک ساعت را انتخاب کنید.";
    else if (isFull(slot)) errs.slot = "این ساعت پر شده است؛ ساعت دیگری را انتخاب کنید.";
    else if (isPast(slot)) errs.slot = "این ساعت گذشته است؛ ساعت بعدی را انتخاب کنید.";
    if (name.trim().length < 2) errs.name = "نام را کامل بنویسید.";
    if (!/^09\d{9}$/.test(faToEn(phone).replace(/\s/g, ""))) errs.phone = "شمارهٔ موبایل با ۰۹ شروع می‌شود؛ ۱۱ رقم.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("MN");
    add({ code: c, date, slot, party, branch: branch.name, name: name.trim() });
    setDone(c);
  };

  const panel = done ? (
    <div className="ok-note" role="status">
      <p>
        رزرو شما ثبت شد. کد رزرو: <b>{done}</b>
      </p>
      {items[0] ? (
        <p style={{ marginTop: 6 }}>
          {String(items[0].branch)} — {faDate(String(items[0].date))}، ساعت {String(items[0].slot)} —{" "}
          {toFaDigits(Number(items[0].party))} نفر
        </p>
      ) : null}
      <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 8 }}>
        رزرو در همین مرورگر ذخیره شده و در بخش «رزروهای من» قابل لغو است.
      </p>
      <button
        type="button"
        className="btn btn-line"
        style={{ marginTop: 16 }}
        onClick={() => {
          setDone(null);
          setSlot(null);
        }}
      >
        رزرو جدید
      </button>
    </div>
  ) : (
    <form onSubmit={submit} noValidate className="res-form">
      <Field label="شعبه">
        <select className="u-select" value={branchId} onChange={(e) => changeBranch(e.target.value)}>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name} ({b.area})
            </option>
          ))}
        </select>
      </Field>

      <Field label="روز" error={errors.date} required>
        <input
          className="u-input"
          type="date"
          dir="ltr"
          value={date}
          min={todayISO || undefined}
          onChange={(e) => changeDate(e.target.value)}
        />
      </Field>

      <div className="group-field">
        <span className="group-label">
          ساعت
          {errors.slot ? (
            <span role="alert" className="group-error">
              {errors.slot}
            </span>
          ) : null}
        </span>
        <div className="slots" role="group" aria-label="انتخاب ساعت">
          {branch.slots.map((s) => {
            const full = isFull(s);
            const past = isPast(s);
            return (
              <button
                key={s}
                type="button"
                className="slot"
                aria-pressed={slot === s}
                disabled={full || past}
                title={full ? "پر است" : undefined}
                onClick={() => setSlot(s)}
              >
                {s}
                {full ? <small> — پر</small> : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="group-field">
        <span className="group-label">تعداد نفرات</span>
        <div className="party-row" role="group" aria-label="انتخاب تعداد نفرات">
          {partyOptions.map((n) => (
            <button key={n} type="button" className="party" aria-pressed={party === n} onClick={() => setParty(n)}>
              {toFaDigits(n)}
            </button>
          ))}
        </div>
        <p className="res-note">جمع‌های بیشتر از ۸ نفر: تلفن شعبهٔ سرچشمه؛ تالار کوچک تا ۲۰ نفر جا می‌دهد.</p>
      </div>

      <Field label="نام" error={errors.name} required>
        <input className="u-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </Field>
      <Field label="شمارهٔ موبایل" error={errors.phone} required>
        <input
          className="u-input"
          type="tel"
          dir="ltr"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          autoComplete="tel"
          inputMode="tel"
          placeholder="0912…"
        />
      </Field>

      <button type="submit" className="btn btn-solid">
        صدور کد رزرو
      </button>
      <p style={{ color: "var(--muted)", fontSize: 12.5 }}>
        این فرم نمایشی است؛ رزرو فقط در همین مرورگر ذخیره می‌شود.
      </p>
    </form>
  );

  return (
    <div className="res-grid">
      {panel}
      <BookingsList items={items} remove={remove} />
    </div>
  );
}

/* ---------- فرم تماس ---------- */

export function ContactForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState(contact.topics[0]);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "نام را کامل بنویسید.";
    if (!/^09\d{9}$/.test(faToEn(phone).replace(/\s/g, ""))) errs.phone = "شمارهٔ موبایل با ۰۹ شروع می‌شود؛ ۱۱ رقم.";
    if (message.trim().length < 10) errs.message = "چند جملهٔ بیشتر بنویسید تا دقیق پاسخ دهیم.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setCode(makeCode("MN"));
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>
          پیام شما ثبت شد. کد پیگیری: <b>{code}</b>
        </p>
        <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 8 }}>
          معمولاً تا یک روز پاسخ می‌دهیم. برای رزرو سریع، تلفن شعبه سریع‌تر است.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="نام" error={errors.name} required>
        <input className="u-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </Field>
      <Field label="شمارهٔ موبایل" error={errors.phone} required>
        <input
          className="u-input"
          type="tel"
          dir="ltr"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          autoComplete="tel"
          inputMode="tel"
          placeholder="0912…"
        />
      </Field>
      <Field label="موضوع">
        <select className="u-select" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {contact.topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field label="پیام" error={errors.message} required>
        <textarea className="u-textarea" value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      <button type="submit" className="btn btn-solid">
        ارسال پیام
      </button>
      <p style={{ color: "var(--muted)", fontSize: 12.5 }}>
        این فرم نمایشی است؛ پیام واقعی ارسال نمی‌شود.
      </p>
    </form>
  );
}

/* ---------- نوار غذای شنبه (در صفحهٔ خانه) ---------- */

export function SaturdayBand() {
  return (
    <div className="sat-band">
      <div className="u-container sat-in">
        <span className="sat-label">{saturdayDish.label}</span>
        <span className="sat-name">{saturdayDish.name}</span>
        <span className="sat-note">{saturdayDish.note}؛ {saturdayDish.extra}</span>
      </div>
    </div>
  );
}
