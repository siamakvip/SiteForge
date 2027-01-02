"use client";

/* Interactive components of Mehr o Namak (client island) — English tree.
 * Logic is identical to components.tsx; only display strings differ.
 * Digits stay Latin, currency uses tomanEn, dates use the en-GB locale. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu as MenuIcon, X } from "lucide-react";
import { DemoFooter, Field, Tabs, cn } from "@/lib/ui";
import { makeCode, useDemoList, type DemoEntry } from "@/lib/demo";
import {
  brand,
  branches,
  dishes,
  menuCats,
  menuNote,
  nav,
  saturdayDish,
  contact,
  tomanEn,
  type Branch,
  type Dish,
} from "./content.en";

/* ---------- small helpers ---------- */

function hashStr(s: string): number {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
  return h;
}

function slotMinutes(slot: string): number {
  const [h, m] = slot.split(":").map(Number);
  return h * 60 + (m || 0);
}

function norm(s: string): string {
  return s.toLowerCase().trim();
}

function enDate(iso: string): string {
  try {
    return new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" });
  } catch {
    return iso;
  }
}

/* ---------- top bar ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const path = pathname?.endsWith("/") ? pathname : `${pathname}/`;

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/en/mehr-namak/" className="brand" aria-current={path === "/en/mehr-namak/" ? "page" : undefined}>
          Mehr<b> o </b>Namak
        </Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-controls="mehrn-nav"
          aria-label="Toggle the menu"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <MenuIcon size={18} aria-hidden="true" />}
        </button>
        <nav id="mehrn-nav" className={cn("nav-links", open && "open")} aria-label="Main menu">
          {nav.map((n) => {
            const current = path === n.href || path.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href} aria-current={current ? "page" : undefined} onClick={() => setOpen(false)}>
                {n.label}
              </Link>
            );
          })}
          <Link href="/en/mehr-namak/reserve/" className="nav-cta" onClick={() => setOpen(false)}>
            Book a table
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
          <p style={{ color: "var(--muted)", fontSize: 14, maxWidth: "34ch" }}>{brand.tagline}</p>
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
          <p className="foot-title">Branches</p>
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

/* ---------- dish row with dotted leader ---------- */

export function DishRow({ d, showCat = false }: { d: Dish; showCat?: boolean }) {
  return (
    <div className="mi">
      <div className="mi-line">
        <span className="mi-name">
          {d.href ? <Link href={d.href}>{d.name}</Link> : d.name}
        </span>
        <span className="mi-dots" aria-hidden="true" />
        <span className="mi-price">{tomanEn(d.price)}</span>
      </div>
      <div className="mi-sub">
        {showCat ? <span className="mi-cat">{d.cat}</span> : null}
        <span className="mi-desc">{d.desc}</span>
        {d.badge ? (
          <span className={cn("badge", d.badge === "Spicy" ? "badge-hot" : "badge-nut")}>{d.badge}</span>
        ) : null}
        {d.href ? (
          <Link className="mi-link" href={d.href}>
            Read this dish's story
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

/* ---------- menu board: live search + tabs ---------- */

export function MenuBoard() {
  const [q, setQ] = useState("");
  const query = norm(q);
  const searching = query.length > 0;
  const results = searching
    ? dishes.filter((d) => norm(d.name).includes(query) || norm(d.desc).includes(query))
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
          <span className="search-label">Search the menu</span>
          <input
            className="u-input menu-search"
            type="search"
            placeholder="e.g. kebab, saffron, doogh"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <p className="menu-legend">
          <span>Badges:</span>
          <span className="badge badge-hot">Spicy</span>
          <span className="badge badge-nut">Nuts</span>
        </p>
      </div>

      {searching ? (
        <div aria-live="polite">
          <p className="menu-count">
            {results.length > 0
              ? `${results.length} ${results.length === 1 ? "dish" : "dishes"} found for “${q.trim()}”`
              : `Nothing found for “${q.trim()}”`}
          </p>
          {results.length > 0 ? (
            <DishCols list={results} showCat flat />
          ) : (
            <div className="notfound">
              <h3>No matches</h3>
              <p>
                There is nothing by that name on our menu. Try “kebab” or “saffron” — or keep scrolling; the menu is short.
              </p>
            </div>
          )}
        </div>
      ) : (
        <Tabs
          items={tabs}
          label="Menu categories"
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

/* ---------- branch open/closed badge (computed from the device clock) ---------- */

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
      {state === "unknown" ? "Today's status" : state === "open" ? "Open now" : "Closed"}
    </p>
  );
}

/* ---------- branches tabs ---------- */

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
        <p className="b-status-note">This status is read from your device's clock and refreshes every minute.</p>
        <p className="b-addr">
          <span className="b-label">Address</span>
          {b.address}
        </p>
        <p className="b-feats">{b.features}</p>
        <Link className="btn btn-line" href="/en/mehr-namak/reserve/">
          Book a table at this branch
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
              <td>Capacity</td>
              <td>{b.capacity}</td>
            </tr>
          </tbody>
        </table>
        <p className="b-phone">
          <span className="b-label">Phone</span>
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
  return <Tabs items={tabs} label="Choose a branch" listClass="b-tabs" tabClass="b-tab" activeClass="b-tab-active" panelClass="b-panelwrap" />;
}

/* ---------- reservation + my reservations (one shared state) ---------- */

const partyOptions = [2, 3, 4, 5, 6, 7, 8];

function BookingsList({ items, remove }: { items: DemoEntry[]; remove: (id: string) => void }) {
  return (
    <aside className="my-bookings">
      <h3>My reservations</h3>
      {items.length === 0 ? (
        <p className="muted">
          No reservations yet. Your code appears here once the form goes through, and it can be cancelled any time.
        </p>
      ) : (
        <ul className="bk-list">
          {items.map((bk) => (
            <li key={bk.id} className="bk">
              <span className="bk-code">{bk.code}</span>
              <span>{String(bk.branch)}</span>
              <span>
                {enDate(String(bk.date))} at {String(bk.slot)}
              </span>
              <span>{Number(bk.party)} guests</span>
              <button
                type="button"
                className="bk-cancel"
                aria-label={`Cancel reservation ${bk.code}`}
                onClick={() => remove(bk.id)}
              >
                Cancel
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
    if (!date) errs.date = "Pick a day.";
    if (!slot) errs.slot = "Choose an hour.";
    else if (isFull(slot)) errs.slot = "That hour is fully booked; please pick another.";
    else if (isPast(slot)) errs.slot = "That hour has passed; choose the next one.";
    if (name.trim().length < 2) errs.name = "Please write your full name.";
    if (!/^09\d{9}$/.test(phone.replace(/\s/g, ""))) errs.phone = "Mobile numbers start with 09 and have 11 digits.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("MN", false);
    add({ code: c, date, slot, party, branch: branch.name, name: name.trim() });
    setDone(c);
  };

  const panel = done ? (
    <div className="ok-note" role="status">
      <p>
        Your reservation went through. Reservation code: <b>{done}</b>
      </p>
      {items[0] ? (
        <p style={{ marginTop: 6 }}>
          {String(items[0].branch)} — {enDate(String(items[0].date))} at {String(items[0].slot)} —{" "}
          {Number(items[0].party)} guests
        </p>
      ) : null}
      <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 8 }}>
        Saved in this browser only; you can cancel it under “My reservations”.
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
        New reservation
      </button>
    </div>
  ) : (
    <form onSubmit={submit} noValidate className="res-form">
      <Field label="Branch">
        <select className="u-select" value={branchId} onChange={(e) => changeBranch(e.target.value)}>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name} ({b.area})
            </option>
          ))}
        </select>
      </Field>

      <Field label="Day" error={errors.date} required>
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
          Hour
          {errors.slot ? (
            <span role="alert" className="group-error">
              {errors.slot}
            </span>
          ) : null}
        </span>
        <div className="slots" role="group" aria-label="Choose an hour">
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
                title={full ? "Taken" : undefined}
                onClick={() => setSlot(s)}
              >
                {s}
                {full ? <small> — full</small> : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="group-field">
        <span className="group-label">Party size</span>
        <div className="party-row" role="group" aria-label="Choose the party size">
          {partyOptions.map((n) => (
            <button key={n} type="button" className="party" aria-pressed={party === n} onClick={() => setParty(n)}>
              {n}
            </button>
          ))}
        </div>
        <p className="res-note">Groups larger than eight: call the Sarcheshmeh branch; the small hall seats up to 20.</p>
      </div>

      <Field label="Name" error={errors.name} required>
        <input className="u-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </Field>
      <Field label="Mobile number" error={errors.phone} required>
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
        Get my reservation code
      </button>
      <p style={{ color: "var(--muted)", fontSize: 12.5 }}>
        This form is a demo; the reservation is saved only in this browser.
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

/* ---------- contact form ---------- */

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
    if (name.trim().length < 2) errs.name = "Please write your full name.";
    if (!/^09\d{9}$/.test(phone.replace(/\s/g, ""))) errs.phone = "Mobile numbers start with 09 and have 11 digits.";
    if (message.trim().length < 10) errs.message = "A few more sentences, please, so we can answer properly.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setCode(makeCode("MN", false));
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>
          Your message went through. Reference code: <b>{code}</b>
        </p>
        <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 8 }}>
          We usually answer within a day. For a quick reservation, the branch phone is faster.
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
          type="tel"
          dir="ltr"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          autoComplete="tel"
          inputMode="tel"
          placeholder="0912…"
        />
      </Field>
      <Field label="Subject">
        <select className="u-select" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {contact.topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field label="Message" error={errors.message} required>
        <textarea className="u-textarea" value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      <button type="submit" className="btn btn-solid">
        Send message
      </button>
      <p style={{ color: "var(--muted)", fontSize: 12.5 }}>
        This form is a demo; no real message is sent.
      </p>
    </form>
  );
}

/* ---------- Saturday dish band (on the home page) ---------- */

export function SaturdayBand() {
  return (
    <div className="sat-band">
      <div className="u-container sat-in">
        <span className="sat-label">{saturdayDish.label}</span>
        <span className="sat-name">{saturdayDish.name}</span>
        <span className="sat-note">{saturdayDish.note}; {saturdayDish.extra}</span>
      </div>
    </div>
  );
}
