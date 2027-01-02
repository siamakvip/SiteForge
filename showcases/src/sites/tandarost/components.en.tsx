"use client";

/* Interactive components of Tandarost Clinic (client island) — English tree.
 * Navigation, specialty tabs, doctor filter, FAQ search,
 * the three-step booking flow and the contact form. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { Menu, X } from "lucide-react";
import { Accordion, DemoFooter, Field, isEmail, Tabs, cn } from "@/lib/ui";
import { makeCode, useDemoList, type DemoEntry } from "@/lib/demo";
import {
  brand,
  contact,
  doctors,
  faq,
  nav,
  slotTimes,
  specialties,
  tomanEn,
  type Doctor,
  type Specialty,
} from "./content.en";

/* ---------- Navigation ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const p = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const isActive = (href: string) =>
    href === "/en/tandarost/" ? p === "/en/tandarost/" : p.startsWith(href);

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/en/tandarost/" className="brand">
          <span className="mark" aria-hidden="true">
            <b>+</b>
          </span>
          Tandarost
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
          <Link href="/en/tandarost/nobat/" className="nav-cta" onClick={() => setOpen(false)}>
            Book an appointment
          </Link>
        </nav>
      </div>
    </header>
  );
}

/* ---------- Footer ---------- */

export function SiteFooter() {
  return (
    <footer>
      <div className="u-container foot-grid">
        <div>
          <p className="foot-title">{brand.name}</p>
          <p className="foot-tag">{brand.tagline}</p>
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
          <p className="foot-title">Reception</p>
          <a href={`tel:${contact.phoneHref}`} dir="ltr" style={{ textAlign: "start" }}>
            {contact.phone}
          </a>
          <a href={`mailto:${contact.email}`} dir="ltr" style={{ textAlign: "start" }}>
            {contact.email}
          </a>
          <p className="muted-note" style={{ marginTop: 6 }}>
            {contact.hours}
          </p>
          <p className="muted-note">{contact.labHours}</p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- Doctor card (shared) ---------- */

export function DoctorCard({ d }: { d: Doctor }) {
  const spec = specialties.find((s) => s.id === d.specId);
  return (
    <article className="doc-card">
      <h3>{d.name}</h3>
      <p className="doc-role">{d.role}</p>
      <p className="doc-days">
        <span>Clinic days: </span>
        {d.days.join(", ")}
      </p>
      <div className="doc-foot">
        <span className="doc-fee">
          Consultation: <b>{tomanEn(d.fee)}</b>
        </span>
        <Link className="doc-link" href="/en/tandarost/nobat/">
          {spec ? `Book ${spec.title}` : "Book an appointment"}
        </Link>
      </div>
    </article>
  );
}

/* ---------- Doctor list with specialty filter ---------- */

export function DoctorFilter() {
  const cats: Array<{ id: Specialty["id"] | "all"; label: string }> = [
    { id: "all", label: "All" },
    ...specialties.map((s) => ({ id: s.id, label: s.title })),
  ];
  const [cat, setCat] = useState<Specialty["id"] | "all">("all");
  const list = cat === "all" ? doctors : doctors.filter((d) => d.specId === cat);

  return (
    <div>
      <div className="chips" role="group" aria-label="Filter by specialty">
        {cats.map((c) => (
          <button
            key={c.id}
            type="button"
            className="chip"
            aria-pressed={cat === c.id}
            onClick={() => setCat(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>
      <p className="count-line" aria-live="polite">
        {list.length} doctors and specialists
      </p>
      <div className="docs">
        {list.map((d) => (
          <DoctorCard key={d.id} d={d} />
        ))}
      </div>
      {list.length === 0 ? (
        <p className="muted-note">No doctors are registered in this specialty yet.</p>
      ) : null}
    </div>
  );
}

/* ---------- Specialty tabs ---------- */

function SpecPanel({ s }: { s: Specialty }) {
  return (
    <div className="spec-panel">
      <p className="lead">{s.blurb}</p>
      <ul className="sub-list">
        {s.subs.map((sub) => (
          <li key={sub.title}>
            <h3>{sub.title}</h3>
            <p>
              {sub.text}
              {sub.price ? <span className="sub-price"> — {sub.price}</span> : null}
            </p>
          </li>
        ))}
      </ul>
      <p className="fee-line">
        {s.fee ? (
          <>
            Consultation fee for this service: <b>{tomanEn(s.fee)}</b> — confirmed at reception
            before payment.
          </>
        ) : (
          s.feeNote
        )}
      </p>
      <div className="panel-actions">
        {s.detail ? (
          <Link className="btn btn-line" href={s.detail.href}>
            {s.detail.label}
          </Link>
        ) : null}
        <Link className="btn btn-solid" href="/en/tandarost/nobat/">
          Book an appointment
        </Link>
      </div>
    </div>
  );
}

export function ServicesTabs() {
  const items = specialties.map((s) => ({
    id: s.id,
    label: s.title,
    content: <SpecPanel s={s} />,
  }));
  return (
    <Tabs
      items={items}
      label="Tandarost Clinic specialties"
      tabClass="tab"
      activeClass="tab-active"
      listClass="tablist"
      panelClass="tabpanel"
    />
  );
}

/* ---------- FAQ: accordion + search ---------- */

const faqAccordionItems = (list: typeof faq) =>
  list.map((f) => ({
    id: f.id,
    title: `${f.q} — ${f.cat}`,
    content: <p>{f.a}</p>,
  }));

export function HomeFaq() {
  return (
    <Accordion
      items={faqAccordionItems(faq.slice(0, 4))}
      titleClass="acc-btn"
      panelClass="acc-panel"
      itemClass="acc-item"
    />
  );
}

export function FaqSearch() {
  const [q, setQ] = useState("");
  const query = q.trim();
  const list = query === "" ? faq : faq.filter((f) => f.q.includes(query) || f.a.includes(query) || f.cat.includes(query));

  return (
    <div>
      <div className="faq-search">
        <label className="u-visually-hidden" htmlFor="faq-q">
          Search the questions
        </label>
        <input
          id="faq-q"
          className="u-input"
          type="search"
          placeholder="e.g. fasting, cancel an appointment, insurance"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <p className="count-line" aria-live="polite">
        {list.length === faq.length
          ? `${faq.length} questions`
          : `${list.length} questions found`}
      </p>
      {list.length === 0 ? (
        <p className="muted-note">
          Nothing matched. Try another phrase, or call reception.
        </p>
      ) : (
        <Accordion
          items={faqAccordionItems(list)}
          titleClass="acc-btn"
          panelClass="acc-panel"
          itemClass="acc-item"
        />
      )}
    </div>
  );
}

/* ---------- Three-step booking + my appointments ---------- */

type Appt = DemoEntry & {
  spec?: string;
  doctor?: string;
  day?: string;
  slot?: string;
  name?: string;
};

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const isoOf = (d: Date): string => {
  const p2 = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
};

const dayLabel = (d: Date): string => {
  try {
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" }).format(d);
  } catch {
    return `${d.getDate()}/${d.getMonth() + 1}`;
  }
};

/** The doctor's clinic days within the next two weeks (fresh at mount, stable during render). */
function nextDays(doc: Doctor): Array<{ iso: string; name: string; label: string }> {
  const out: Array<{ iso: string; name: string; label: string }> = [];
  const today = new Date();
  for (let i = 1; i <= 21 && out.length < 6; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const name = DAY_NAMES[d.getDay()];
    if (doc.days.includes(name as Doctor["days"][number])) {
      out.push({ iso: isoOf(d), name, label: dayLabel(d) });
    }
  }
  return out;
}

/** Slot fullness: deterministic and repeatable based on doctor + date + time. */
function slotFull(doctorId: string, iso: string, slot: string): boolean {
  const s = `${doctorId}|${iso}|${slot}`;
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h) % 5 === 0;
}

/* The English tree accepts Latin digits only; the Persian flow normalises Persian digits. */
const normalizeDigits = (v: string): string => v.replace(/\D/g, "");

const phoneOk = (v: string): boolean => /^09\d{9}$/.test(normalizeDigits(v));

const STEP_LABELS = ["Specialty", "Doctor", "Day & time", "Confirm"];

export function NobatApp() {
  const { items, add, remove, ready } = useDemoList("tnd.appointments");

  const [step, setStep] = useState(0);
  const [specId, setSpecId] = useState<Specialty["id"] | null>(null);
  const [doctorId, setDoctorId] = useState<string | null>(null);
  const [iso, setIso] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<Appt | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);

  const spec = specId ? specialties.find((s) => s.id === specId) ?? null : null;
  const doc = doctorId ? doctors.find((d) => d.id === doctorId) ?? null : null;
  const days = useMemo(() => (doc ? nextDays(doc) : []), [doc]);
  const selDay = iso ? days.find((d) => d.iso === iso) ?? null : null;
  const appts = items as Appt[];

  const pickSpec = (id: Specialty["id"]) => {
    setSpecId(id);
    setDoctorId(null);
    setIso(null);
    setSlot(null);
    setStep(1);
  };

  const pickDoctor = (id: string) => {
    setDoctorId(id);
    setIso(null);
    setSlot(null);
    setStep(2);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Please write your full name.";
    if (!phoneOk(phone)) errs.phone = "The mobile number must start with 09 and be 11 digits long.";
    setErrors(errs);
    if (Object.keys(errs).length > 0 || !spec || !doc || !selDay || !slot) return;
    const entry = add({
      code: makeCode("TD", false),
      spec: spec.title,
      doctor: doc.name,
      day: `${selDay.name} ${selDay.label}`,
      slot,
      name: name.trim(),
      phone: normalizeDigits(phone),
      fee: doc.fee,
    }) as Appt;
    setDone(entry);
  };

  const reset = () => {
    setDone(null);
    setStep(0);
    setSpecId(null);
    setDoctorId(null);
    setIso(null);
    setSlot(null);
    setName("");
    setPhone("");
    setErrors({});
  };

  const stepList = (
    <ol className="steps" aria-label="Booking steps">
      {STEP_LABELS.map((label, i) => {
        const isCurrent = i === step;
        const isPast = i < step;
        const inner = (
          <>
            <span className="steps-n">{i + 1}</span>
            {label}
          </>
        );
        return (
          <li
            key={label}
            className={cn(isCurrent && "on", isPast && "done")}
            aria-current={isCurrent ? "step" : undefined}
          >
            {isPast ? (
              <button type="button" onClick={() => setStep(i)}>
                {inner}
              </button>
            ) : (
              inner
            )}
          </li>
        );
      })}
    </ol>
  );

  return (
    <div className="booking">
      <div>
        {done ? (
          <div className="ok-note" role="status">
            <p>Your appointment is booked.</p>
            <p className="ok-code">Booking code: {done.code}</p>
            <p>
              {done.doctor} — {done.spec}
              <br />
              {done.day}, at {done.slot}
            </p>
            <p>
              The consultation fee is confirmed at reception before payment. You can cancel from
              the &ldquo;My appointments&rdquo; section up to 24 hours in advance.
            </p>
            <div className="ok-actions">
              <a className="btn btn-ghost" href="#my-appts">
                My appointments
              </a>
              <button type="button" className="btn btn-ghost" onClick={reset}>
                Book another appointment
              </button>
            </div>
          </div>
        ) : (
          <>
            {stepList}

            {step === 0 ? (
              <div aria-label="Choose a specialty">
                {specialties.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    className="pick-row"
                    onClick={() => pickSpec(s.id)}
                  >
                    <span className="pick-n">{i + 1}</span>
                    <span className="pick-t">{s.title}</span>
                    <span className="pick-p">
                      {s.fee ? tomanEn(s.fee) : "Depends on the service"}
                    </span>
                    <span className="pick-d">{s.blurb}</span>
                  </button>
                ))}
              </div>
            ) : null}

            {step === 1 && spec ? (
              <div aria-label={`Choose a doctor in ${spec.title}`}>
                <button type="button" className="btn-ghost btn" onClick={() => setStep(0)}>
                  Back to specialties
                </button>
                <div style={{ marginTop: 14 }}>
                  {doctors
                    .filter((d) => d.specId === spec.id)
                    .map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        className="pick-doctor"
                        onClick={() => pickDoctor(d.id)}
                      >
                        <span className="pk-name">{d.name}</span>
                        <span className="pk-role">{d.role}</span>
                        <span className="pk-meta">Clinic days: {d.days.join(", ")}</span>
                        <span className="pk-fee">Consultation fee: {tomanEn(d.fee)}</span>
                      </button>
                    ))}
                </div>
              </div>
            ) : null}

            {step === 2 && doc && spec ? (
              <div aria-label="Choose a day and time">
                <button type="button" className="btn-ghost btn" onClick={() => setStep(1)}>
                  Back to doctors
                </button>
                <p style={{ marginTop: 14 }}>
                  {doc.name}&rsquo;s clinic days over the next two weeks:
                </p>
                <div className="day-chips" role="group" aria-label="Choose a day">
                  {days.map((d) => (
                    <button
                      key={d.iso}
                      type="button"
                      className="day-chip"
                      aria-pressed={iso === d.iso}
                      onClick={() => {
                        setIso(d.iso);
                        setSlot(null);
                      }}
                    >
                      <b>{d.name}</b>
                      {d.label}
                    </button>
                  ))}
                </div>
                {iso ? (
                  <>
                    <p className="count-line">Slots for the selected day:</p>
                    <div className="slots" role="group" aria-label="Choose a time">
                      {slotTimes[spec.id].map((t) => {
                        const full = slotFull(doc.id, iso, t);
                        return (
                          <button
                            key={t}
                            type="button"
                            className="slot"
                            disabled={full}
                            aria-pressed={slot === t}
                            aria-label={full ? `${t} — full` : t}
                            onClick={() => setSlot(t)}
                          >
                            {t}
                          </button>
                        );
                      })}
                    </div>
                    <p className="slot-legend">
                      Grey slots are already taken. The calendar is a demo; for a real appointment,
                      please call reception.
                    </p>
                    <div style={{ marginTop: 18 }}>
                      <button
                        type="button"
                        className="btn btn-solid"
                        disabled={!slot}
                        onClick={() => setStep(3)}
                      >
                        Continue to confirmation
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
            ) : null}

            {step === 3 && spec && doc && selDay && slot ? (
              <form onSubmit={submit} noValidate aria-label="Confirm your appointment">
                <button type="button" className="btn-ghost btn" onClick={() => setStep(2)}>
                  Back to the calendar
                </button>
                <dl style={{ marginTop: 16, fontSize: 14.5 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--line-soft)" }}>
                    <dt style={{ color: "var(--muted)" }}>Specialty</dt>
                    <dd style={{ margin: 0, fontWeight: 500 }}>{spec.title}</dd>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--line-soft)" }}>
                    <dt style={{ color: "var(--muted)" }}>Doctor</dt>
                    <dd style={{ margin: 0, fontWeight: 500 }}>{doc.name}</dd>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--line-soft)" }}>
                    <dt style={{ color: "var(--muted)" }}>Day &amp; time</dt>
                    <dd style={{ margin: 0, fontWeight: 500 }}>
                      {selDay.name} {selDay.label}, at {slot}
                    </dd>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0" }}>
                    <dt style={{ color: "var(--muted)" }}>Consultation fee</dt>
                    <dd style={{ margin: 0, fontWeight: 700 }}>{tomanEn(doc.fee)}</dd>
                  </div>
                </dl>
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
                    inputMode="tel"
                    dir="ltr"
                    placeholder="0912"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    autoComplete="tel"
                  />
                </Field>
                <button type="submit" className="btn btn-solid">
                  Book the appointment
                </button>
                <p className="tiny-note">
                  The final amount is confirmed at reception before payment — the same figure you
                  see on this page.
                </p>
              </form>
            ) : null}
          </>
        )}
      </div>

      <aside className="sum-card" aria-label="Appointment summary and guide">
        <h3>Your selection</h3>
        <dl>
          <div>
            <dt>Specialty</dt>
            <dd>{spec ? spec.title : <span className="sum-empty">—</span>}</dd>
          </div>
          <div>
            <dt>Doctor</dt>
            <dd>{doc ? doc.name : <span className="sum-empty">—</span>}</dd>
          </div>
          <div>
            <dt>Day</dt>
            <dd>{selDay ? `${selDay.name} ${selDay.label}` : <span className="sum-empty">—</span>}</dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>{slot ? slot : <span className="sum-empty">—</span>}</dd>
          </div>
          <div>
            <dt>Consultation fee</dt>
            <dd>
              {doc ? (
                tomanEn(doc.fee)
              ) : spec?.fee ? (
                tomanEn(spec.fee)
              ) : (
                <span className="sum-empty">Announced at reception</span>
              )}
            </dd>
          </div>
        </dl>
        <p className="sum-note">
          Reception: Saturday to Wednesday 8 am to 8 pm, Thursday 8 am to 1 pm. Phone: {contact.phone}
        </p>
        <p className="sum-note">
          This flow is a demo; the booking is stored in this browser only and is not connected to
          the clinic&rsquo;s reception.
        </p>
      </aside>

      <section className="my-appts" aria-labelledby="my-appts-h" style={{ gridColumn: "1 / -1" }}>
        <h2 id="my-appts-h">My appointments</h2>
        {!ready ? null : appts.length === 0 ? (
          <p className="muted-note">
            No bookings in this browser yet. When you book, it appears here together with its code.
          </p>
        ) : (
          <ul className="appt-list">
            {appts.map((a) => (
              <li key={a.id} className="appt-item">
                <div>
                  <p className="appt-code">Booking code: {a.code}</p>
                  <p className="appt-who">
                    {a.doctor} — {a.spec}
                  </p>
                  <p className="appt-meta">
                    {a.day}, at {a.slot}
                  </p>
                </div>
                {cancelId === a.id ? (
                  <span className="appt-confirm">
                    Cancel this appointment?
                    <button
                      type="button"
                      className="yes"
                      onClick={() => {
                        remove(a.id);
                        setCancelId(null);
                      }}
                    >
                      Yes, cancel it
                    </button>
                    <button type="button" className="no" onClick={() => setCancelId(null)}>
                      Keep it
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    className="appt-cancel-btn"
                    onClick={() => setCancelId(a.id)}
                  >
                    Cancel booking
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {ready && appts.length > 0 ? (
          <p className="tiny-note">
            This list is stored in this browser only and is not connected to the clinic&rsquo;s
            reception.
          </p>
        ) : null}
      </section>
    </div>
  );
}

/* ---------- Contact form ---------- */

export function ContactForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [kind, setKind] = useState(contact.formKinds[0]);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);
  const { add } = useDemoList("tnd.messages");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Please write your full name.";
    if (!phoneOk(phone)) errs.phone = "The mobile number must start with 09 and be 11 digits long.";
    if (email.trim() !== "" && !isEmail(email)) errs.email = "That email address is not valid.";
    if (message.trim().length < 15)
      errs.message = "Please write a few more sentences so we can answer precisely.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const entry = add({
      code: makeCode("TDM", false),
      kind,
      name: name.trim(),
      phone: normalizeDigits(phone),
    });
    setCode(entry.code);
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>Your message is recorded. Reference code: </p>
        <p className="ok-code">{code}</p>
        <p>
          We usually reply within one business day. For urgent matters, calling reception is
          faster.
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
          inputMode="tel"
          dir="ltr"
          placeholder="0912"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          autoComplete="tel"
        />
      </Field>
      <Field label="Email (optional)" error={errors.email}>
        <input
          className="u-input"
          type="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
      </Field>
      <Field label="Subject">
        <select className="u-select" value={kind} onChange={(e) => setKind(e.target.value)}>
          {contact.formKinds.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </Field>
      <Field label="Message" error={errors.message} required>
        <textarea
          className="u-textarea"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        Send message
      </button>
      <p className="tiny-note">This form is a demo; no real reply is sent.</p>
    </form>
  );
}
