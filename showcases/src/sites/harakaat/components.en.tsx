"use client";

/* Site-specific components for Harakaat Studio (client island) — English tree. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Menu, X } from "lucide-react";
import { DemoFooter, Field, Reveal, Tabs, cn, useLocalStorage } from "@/lib/ui";
import { makeCode, useDemoList, type DemoEntry } from "@/lib/demo";
import {
  brand,
  classLevels,
  classTypes,
  classes,
  contactInfo,
  days,
  hero,
  levelOrder,
  nav,
  planFeatures,
  plans,
  slotCountFor,
  slots,
  slotsByDay,
  tomanEn,
  trialTimes,
  type ClassLevel,
  type ClassType,
  type Slot,
} from "./content.en";

/* ---------- helpers ---------- */

function normPath(p: string): string {
  return p.replace(/\/+$/, "") || "/";
}

type BookingEntry = DemoEntry & {
  slotKey: string;
  day: string;
  time: string;
  className: string;
};

/* ---------- top bar ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const path = normPath(usePathname() ?? "/");

  const isActive = (href: string) => {
    const h = normPath(href);
    return path === h || (h !== "/en/harakaat" && path.startsWith(h + "/"));
  };

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/en/harakaat/" className="brand" aria-label="Harakaat Studio — home">
          {brand.short}
          <span className="brand-mark" aria-hidden="true" />
        </Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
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
          <Link href="/en/harakaat/contact/" className="nav-cta" onClick={() => setOpen(false)}>
            Trial session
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
          <p className="foot-muted">
            {brand.tagline} 45-minute group classes in strength, cardio and mobility for working
            professionals, in Saadat Abad.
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
          <Link href="/en/harakaat/contact/">Trial session</Link>
        </div>
        <div>
          <p className="foot-title">Contact</p>
          <a href={contactInfo.phoneHref} dir="ltr" style={{ textAlign: "start" }}>
            {contactInfo.phone}
          </a>
          <a href={`mailto:${contactInfo.email}`} dir="ltr" style={{ textAlign: "start" }}>
            {contactInfo.email}
          </a>
          <p className="foot-muted" style={{ marginTop: 6 }}>
            {contactInfo.hours}
          </p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- home hero ---------- */

export function Hero() {
  return (
    <div className="u-container hero">
      <div>
        <p className="hero-kicker">{hero.kicker}</p>
        <h1>
          <span className="hero-word">{hero.titleLime}</span>
          <br />
          {hero.titleRest}
        </h1>
        <p className="lead">{hero.lead}</p>
        <div className="hero-meta">
          {hero.meta.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
        <div className="hero-cta">
          <Link href={hero.primaryCta.href} className="btn btn-solid">
            {hero.primaryCta.label}
          </Link>
          <Link href={hero.secondaryCta.href} className="btn btn-line">
            {hero.secondaryCta.label}
          </Link>
        </div>
      </div>
      <figure className="hero-figure">
        <img src={hero.image.src} alt={hero.image.alt} width={1344} height={768} />
        <figcaption>
          <span>{hero.image.caption}</span>
          <span>Seven days a week</span>
        </figcaption>
      </figure>
    </div>
  );
}

/* ---------- class index with type/level filters ---------- */

export function ClassIndex() {
  const [type, setType] = useState<"All" | ClassType>("All");
  const [level, setLevel] = useState<"All" | ClassLevel>("All");
  const list = classes.filter(
    (c) => (type === "All" || c.type === type) && (level === "All" || c.level === level),
  );

  return (
    <div>
      <div className="chips" role="group" aria-label="Filter by class type">
        {classTypes.map((t) => (
          <button
            key={t}
            type="button"
            className="chip"
            aria-pressed={type === t}
            onClick={() => setType(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="chips" role="group" aria-label="Filter by class level">
        {classLevels.map((l) => (
          <button
            key={l}
            type="button"
            className="chip"
            aria-pressed={level === l}
            onClick={() => setLevel(l)}
          >
            {l === "All" ? "All levels" : l}
          </button>
        ))}
      </div>
      <p className="fcount" aria-live="polite">
        <b>{list.length}</b> of {classes.length} classes
      </p>

      {list.length === 0 ? (
        <div className="empty-note">
          <p>No class matches this type and level combination yet.</p>
          <button
            type="button"
            className="btn btn-line btn-mini"
            onClick={() => {
              setType("All");
              setLevel("All");
            }}
          >
            Clear filters
          </button>
          <Link href="/en/harakaat/schedule/" className="sec-link">
            See the weekly schedule
          </Link>
        </div>
      ) : (
        <div aria-live="polite">
          {list.map((c, i) => (
            <Reveal key={c.id} delay={i * 30}>
              <div className="crow">
                <span className="crow-idx">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <p className="crow-name">{c.name}</p>
                  <p className="crow-focus">{c.focus}</p>
                </div>
                <div className="crow-meta">
                  <span>
                    {c.type} — coached by {c.coach}
                  </span>
                  <span className="dots">
                    <span className="dotset" role="img" aria-label={`Level: ${c.level}`}>
                      {levelOrder.map((l, li) => (
                        <i key={l} className={li <= levelOrder.indexOf(c.level) ? "dot on" : "dot"} />
                      ))}
                    </span>
                    {c.level} · {slotCountFor(c.name)} slots a week
                  </span>
                </div>
                <div className="crow-action">
                  {c.detailHref ? (
                    <Link href={c.detailHref} className="crow-link">
                      Session structure
                    </Link>
                  ) : (
                    <Link href="/en/harakaat/schedule/" className="sec-link">
                      Days it runs
                    </Link>
                  )}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- schedule: day tabs + slot booking ---------- */

function SlotTable({
  dayIdx,
  remaining,
  isBooked,
  onReserve,
}: {
  dayIdx: number;
  remaining: (s: Slot) => number;
  isBooked: (s: Slot) => boolean;
  onReserve: (s: Slot) => void;
}) {
  const rows = slotsByDay[dayIdx];
  return (
    <div className="tbl-wrap">
      <table className="sched-table">
        <thead>
          <tr>
            <th scope="col">Time</th>
            <th scope="col">Class</th>
            <th scope="col">Coach</th>
            <th scope="col">Hall</th>
            <th scope="col">Capacity</th>
            <th scope="col">Book</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((slot) => {
            const rem = remaining(slot);
            const full = rem <= 0;
            const booked = isBooked(slot);
            return (
              <tr key={slot.key}>
                <td className="t-time">{slot.time}</td>
                <td>{slot.className}</td>
                <td className="t-muted">{slot.coach}</td>
                <td className="t-muted">{slot.room}</td>
                <td className="t-cap">
                  {full ? (
                    <span className="badge-full">Full</span>
                  ) : (
                    <span>
                      {rem} of {slot.cap} spots
                    </span>
                  )}
                </td>
                <td>
                  {booked ? (
                    <span className="booked-tag">Booked</span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-solid btn-mini"
                      disabled={full}
                      onClick={() => onReserve(slot)}
                      aria-label={`Book ${slot.className} on ${slot.day} at ${slot.time}`}
                    >
                      Book
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function DaySchedule() {
  const [taken, setTaken] = useLocalStorage<Record<string, number>>("harakaat.slots", {});
  const { items, add, remove } = useDemoList("harakaat.bookings");
  const bookings = items as BookingEntry[];

  const currentTaken = (slot: Slot) => taken[slot.key] ?? slot.base;
  const remaining = (slot: Slot) => Math.max(0, slot.cap - currentTaken(slot));
  const isBooked = (slot: Slot) => bookings.some((b) => b.slotKey === slot.key);

  const reserve = (slot: Slot) => {
    if (remaining(slot) <= 0 || isBooked(slot)) return;
    setTaken({ ...taken, [slot.key]: currentTaken(slot) + 1 });
    add({
      code: makeCode("HK", false),
      slotKey: slot.key,
      day: slot.day,
      time: slot.time,
      className: slot.className,
    });
  };

  const cancel = (b: BookingEntry) => {
    remove(b.id);
    const slot = slots.find((s) => s.key === b.slotKey);
    const base = slot ? slot.base : 0;
    const cur = taken[b.slotKey] ?? base;
    setTaken({ ...taken, [b.slotKey]: Math.max(base, cur - 1) });
  };

  const dayItems = days.map((d, i) => ({
    id: `day-${i}`,
    label: d,
    content: (
      <SlotTable dayIdx={i} remaining={remaining} isBooked={isBooked} onReserve={reserve} />
    ),
  }));

  return (
    <div>
      <Tabs
        items={dayItems}
        label="Days of the week"
        listClass="daytabs"
        tabClass="daytab"
        activeClass="daytab-on"
      />

      <div style={{ marginTop: 44 }}>
        <h2>My bookings</h2>
        {bookings.length === 0 ? (
          <p className="bk-meta" style={{ marginTop: 10 }}>
            You have no active bookings; the slots above can be reserved right now.
          </p>
        ) : (
          <div style={{ marginTop: 10 }}>
            {bookings.map((b) => (
              <div className="bk-row" key={b.id}>
                <div>
                  <b className="bk-code">{b.code}</b>
                  <span className="bk-meta">
                    {" "}
                    — {b.day} at {b.time} — {b.className}
                  </span>
                </div>
                <button type="button" className="btn btn-line btn-mini" onClick={() => cancel(b)}>
                  Cancel booking
                </button>
              </div>
            ))}
          </div>
        )}
        <p className="form-hint" style={{ marginTop: 12 }}>
          Bookings are saved only in this browser and are not sent to the studio.
        </p>
      </div>
    </div>
  );
}

/* ---------- plan compare ---------- */

export function PlanCompare() {
  const [selected, setSelected] = useLocalStorage<{ id: string; name: string } | null>(
    "harakaat.plan",
    null,
  );

  return (
    <div>
      <div className="tbl-wrap">
        <table className="plan-table">
          <thead>
            <tr>
              <th scope="col">Compare plans</th>
              {plans.map((p) => (
                <th key={p.id} scope="col">
                  <span className="plan-name">{p.name}</span>
                  <span className="plan-sub">{p.note}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Monthly price</td>
              {plans.map((p) => (
                <td key={p.id} className="plan-price">
                  {tomanEn(p.price)}
                </td>
              ))}
            </tr>
            {planFeatures.map((f) => (
              <tr key={f.label}>
                <td>{f.label}</td>
                {f.values.map((v, vi) => (
                  <td key={vi}>{v}</td>
                ))}
              </tr>
            ))}
            <tr>
              <td>Choose a plan</td>
              {plans.map((p) => (
                <td key={p.id}>
                  <div className="plan-sel">
                    <button
                      type="button"
                      className={selected?.id === p.id ? "btn btn-line btn-mini" : "btn btn-solid btn-mini"}
                      aria-pressed={selected?.id === p.id}
                      onClick={() => setSelected({ id: p.id, name: p.name })}
                    >
                      {selected?.id === p.id ? "Selected" : "Select"}
                    </button>
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {selected ? (
        <div className="ok-note" role="status" style={{ marginTop: 24 }}>
          <p>
            The &ldquo;{selected.name}&rdquo; plan is selected; it pre-fills the trial session form
            automatically.
          </p>
          <p className="ok-sub">
            <Link href="/en/harakaat/contact/" className="sec-link">
              Go to the trial session form
            </Link>
          </p>
        </div>
      ) : (
        <p className="tbl-note" style={{ marginTop: 16 }}>
          The selected plan pre-fills the trial session form; payment happens after the assessment
          session and prices are reviewed every season.
        </p>
      )}
    </div>
  );
}

/* ---------- trial session form ---------- */

const NO_PLAN = "No plan — trial session only";

export function TrialForm() {
  const [prefill] = useLocalStorage<{ id: string; name: string } | null>("harakaat.plan", null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [day, setDay] = useState(days[0]);
  const [time, setTime] = useState(trialTimes[0]);
  const [plan, setPlan] = useState(NO_PLAN);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);
  const [, setTrials] = useLocalStorage<Array<Record<string, string>>>("harakaat.trials", []);

  const planOptions = [NO_PLAN, ...plans.map((p) => p.name)];

  useEffect(() => {
    if (prefill?.name) setPlan(prefill.name);
  }, [prefill]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Please write your full name.";
    if (!/^09\d{9}$/.test(phone.trim()))
      errs.phone = "Write your mobile number as 11 digits starting with 09.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("HK", false);
    setTrials([{ code: c, name: name.trim(), day, time, plan, note: note.trim() }]);
    setCode(c);
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>
          Your trial session request is in. Tracking code: <b>{code}</b>
        </p>
        <p className="ok-sub">
          You suggested {day} at {time}. We will call within one working day to confirm the final
          slot; bring indoor trainers and a towel.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="Full name" error={errors.name} required>
        <input
          className="u-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
        />
      </Field>
      <Field label="Mobile number" error={errors.phone} required>
        <input
          className="u-input"
          type="tel"
          dir="ltr"
          inputMode="numeric"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          autoComplete="tel"
        />
      </Field>
      <Field label="Preferred day">
        <select className="u-select" value={day} onChange={(e) => setDay(e.target.value)}>
          {days.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </Field>
      <Field label="Preferred time">
        <select className="u-select" value={time} onChange={(e) => setTime(e.target.value)}>
          {trialTimes.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field label="Plan of interest">
        <select className="u-select" value={plan} onChange={(e) => setPlan(e.target.value)}>
          {planOptions.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </Field>
      <Field label="A short note (training background, injuries, goal)">
        <textarea
          className="u-textarea"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        Request a trial session
      </button>
      <p className="form-hint">
        {contactInfo.bring} This form is a demo; no real request is sent.
      </p>
    </form>
  );
}
