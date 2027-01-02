"use client";

/* Site-specific components for Reshteh Conference (client island) — English tree. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { Menu, X, Plus, Minus } from "lucide-react";
import {
  Accordion,
  DemoFooter,
  Field,
  Modal,
  Tabs,
  cn,
  isEmail,
  useLocalStorage,
} from "@/lib/ui";
import { makeCode, useCountdown, useDemoList } from "@/lib/demo";
import {
  brand,
  contact,
  days,
  faq,
  hero,
  nav,
  sessionTitlesOf,
  sessionsByDay,
  speakersOfTrack,
  tiers,
  tomanEn,
  tracks,
  type Session,
  type Speaker,
  type Tier,
} from "./content.en";

/* ---------- top bar ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const norm = (p: string) => p.replace(/\/+$/, "") || "/";

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/en/reshteh-conf/" className="brand">
          Reshteh<b>.</b>
        </Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-controls="rsh-nav"
          aria-label="Toggle menu"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
        <nav
          id="rsh-nav"
          className={cn("nav-links", open && "open")}
          aria-label="Main conference menu"
        >
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={pathname && norm(pathname) === norm(n.href) ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {n.label}
            </Link>
          ))}
          <Link href="/en/reshteh-conf/ticket/" className="nav-cta" onClick={() => setOpen(false)}>
            Buy a ticket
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
          <p className="foot-brand">
            Reshteh Conference<b>.</b>
          </p>
          <p style={{ color: "var(--muted)", fontSize: 14 }}>
            {brand.edition} — {brand.focus}
          </p>
          <p style={{ color: "var(--muted)", fontSize: 14 }}>
            {brand.dates} · {brand.place}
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
          <Link href="/en/reshteh-conf/ticket/">Tickets</Link>
        </div>
        <div>
          <p className="foot-title">Secretariat</p>
          <a href={`tel:${contact.phone.replace(/[^\d]/g, "")}`}>{contact.phone}</a>
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 6 }}>{contact.hours}</p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- countdown to the conference ---------- */

export function Countdown() {
  const c = useCountdown(brand.datesISO);

  if (c.passed) {
    return (
      <div className="count">
        <div className="count-done" role="status">
          <span className="count-done-label">{hero.archive.label}</span>
          <p>{hero.archive.note}</p>
        </div>
        <Link href="/en/reshteh-conf/schedule/" className="btn btn-line btn-mini">
          Browse this edition's schedule
        </Link>
      </div>
    );
  }

  const cells = [
    { v: c.days, u: hero.countLabels[0] },
    { v: c.hours, u: hero.countLabels[1] },
    { v: c.minutes, u: hero.countLabels[2] },
    { v: c.seconds, u: hero.countLabels[3] },
  ];

  return (
    <div className="count">
      <span className="count-title">Until the gates open</span>
      <div className="count-cells" role="timer" aria-label="Countdown to the start of the conference">
        {cells.map((cell) => (
          <div className="count-cell" key={cell.u}>
            <span className="count-num">{String(cell.v).padStart(2, "0")}</span>
            <span className="count-unit">{cell.u}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- one day's timeline ---------- */

function TimelineRows({ items, onOpen }: { items: Session[]; onOpen: (s: Session) => void }) {
  return (
    <div className="tl">
      {items.map((s) => (
        <button
          key={s.id}
          type="button"
          className="tl-row"
          onClick={() => onOpen(s)}
          aria-haspopup="dialog"
          aria-label={`Session details: ${s.title}`}
        >
          <span className="tl-time">{s.time}</span>
          <span>
            <span className="tl-title">{s.title}</span>
            <span className="tl-sp">{s.speaker}</span>
          </span>
          <span className="tl-hall">{`${s.hall} Hall`}</span>
          <span className="tl-track">{s.track}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------- schedule: day tabs + session modal ---------- */

export function ScheduleBoard() {
  const [selected, setSelected] = useState<Session | null>(null);

  const dayItems = useMemo(
    () =>
      days.map((d, i) => ({
        id: d.key,
        label: (
          <>
            {d.label}
            <small>{d.date}</small>
          </>
        ),
        content: (
          <>
            <p className="form-hint" style={{ padding: "12px 12px 2px" }}>
              {`Hours for this day: ${d.hours} — open any row to see the session details.`}
            </p>
            <TimelineRows items={sessionsByDay(i as 0 | 1 | 2)} onOpen={setSelected} />
          </>
        ),
      })),
    [],
  );

  const s = selected;

  return (
    <div>
      <Tabs
        items={dayItems}
        label="Conference days"
        listClass="daytabs"
        tabClass="daytab"
        activeClass="daytab-on"
      />
      {s ? (
        <Modal open onClose={() => setSelected(null)} title={s.title}>
          <div className="s-modal-specs">
            <span className="s-spec">
              <time>{s.time}</time> · {days[s.day].date}
            </span>
            <span className="s-spec">{`${s.hall} Hall`}</span>
            <span className="s-spec">{s.track}</span>
            <span className="s-spec">{`Level: ${s.level}`}</span>
          </div>
          <p className="s-modal-abs">{s.abs}</p>
          <p style={{ marginTop: 12, fontSize: 14.5, color: "var(--muted)" }}>
            Speaker: <b style={{ color: "var(--ink)", fontWeight: 500 }}>{s.speaker}</b>
          </p>
          <div className="s-modal-foot">
            {s.href ? (
              <Link href={s.href} className="s-modal-link">
                Full session page
              </Link>
            ) : null}
            <span className="s-modal-hint">Esc to close</span>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

/* ---------- speaker filter by track ---------- */

function SpeakerRow({ sp }: { sp: Speaker }) {
  const titles = sessionTitlesOf(sp.name);
  return (
    <div className={cn("sp-row", !sp.photo && "no-photo")}>
      {sp.photo ? (
        <img
          className="sp-photo"
          src={sp.photo.src}
          alt={sp.photo.alt}
          loading="lazy"
          width={84}
          height={84}
        />
      ) : null}
      <div>
        <span className="sp-name">{sp.name}</span>
        <br />
        <span className="sp-track">{sp.track}</span>
      </div>
      <div>
        <span className="sp-role">{sp.role}</span>
        <span className="sp-bio">{sp.bio}</span>
      </div>
      <div className="sp-sessions">
        {titles.length > 0 ? (
          titles.map((t) => <span key={t}>{t}</span>)
        ) : (
          <span>Appears in panels and workshops</span>
        )}
      </div>
    </div>
  );
}

export function SpeakerList() {
  const [track, setTrack] = useState<(typeof tracks)[number] | "All">("All");
  const list = speakersOfTrack(track);

  return (
    <div>
      <div className="chips" role="group" aria-label="Filter speakers by track">
        {(["All", ...tracks] as const).map((t) => (
          <button
            key={t}
            type="button"
            className="chip"
            aria-pressed={track === t}
            onClick={() => setTrack(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <p className="count-live" style={{ marginTop: 14 }} aria-live="polite">
        <b>{list.length}</b>{" "}
        speakers in this track
      </p>
      <div className="sp-list">
        {list.map((sp) => (
          <SpeakerRow key={sp.name} sp={sp} />
        ))}
      </div>
    </div>
  );
}

/* ---------- tickets: pick tier → quantity → total → form ---------- */

export function TicketPurchase() {
  const [tierId, setTierId] = useState<Tier["id"]>("regular");
  const [qty, setQty] = useState(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [doneCode, setDoneCode] = useState<string | null>(null);
  const { items, add } = useDemoList("rsh.orders");

  const tier = tiers.find((t) => t.id === tierId) ?? tiers[1];
  const total = tier.price * qty;

  const pickTier = (t: Tier) => {
    setTierId(t.id);
    setQty((q) => Math.min(Math.max(q, t.minQty), t.maxQty));
    setDoneCode(null);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 3) errs.name = "Please enter the buyer's full name.";
    if (!isEmail(email)) errs.email = "That email address doesn't look valid.";
    if (qty < tier.minQty) errs.qty = `The ${tier.name} tier starts at ${tier.minQty} tickets.`;
    if (qty > tier.maxQty) errs.qty = `The ${tier.name} tier is capped at ${tier.maxQty} tickets.`;
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const entry = add({ code: makeCode("RS", false), tier: tier.name, qty });
    setDoneCode(entry.code);
  };

  const orders = items.map((o) => ({
    id: o.id,
    code: o.code,
    tier: typeof o.tier === "string" ? o.tier : "",
    qty: typeof o.qty === "number" ? o.qty : 0,
  }));

  return (
    <div className="buy">
      <h2>Complete your demo purchase</h2>
      <p className="form-hint" style={{ marginTop: 4 }}>
        Pick a tier, set the quantity and watch the total; no real payment is involved.
      </p>

      <form onSubmit={submit} noValidate style={{ marginTop: 20 }}>
        <div className="buy-grid">
          <Field label="Ticket tier">
            <select
              className="u-select"
              value={tierId}
              onChange={(e) => pickTier(tiers.find((t) => t.id === (e.target.value as Tier["id"])) ?? tiers[1])}
            >
              {tiers.map((t) => (
                <option key={t.id} value={t.id}>
                  {`${t.name} — ${tomanEn(t.price)} per ${t.unit}`}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Quantity" error={errors.qty}>
            <div className="qty">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={qty <= tier.minQty}
                onClick={() => setQty((q) => Math.max(tier.minQty, q - 1))}
              >
                <Minus size={16} aria-hidden="true" />
              </button>
              <span className="qty-value" aria-live="polite">
                {qty}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={qty >= tier.maxQty}
                onClick={() => setQty((q) => Math.min(tier.maxQty, q + 1))}
              >
                <Plus size={16} aria-hidden="true" />
              </button>
            </div>
          </Field>

          <Field label="Buyer name" error={errors.name} required>
            <input className="u-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </Field>

          <Field label="Email" error={errors.email} required>
            <input
              className="u-input"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </Field>
        </div>

        <div className="buy-summary">
          <span style={{ color: "var(--muted)", fontSize: 14 }}>
            Order total: {tier.name} × {qty}
          </span>
          <span className="buy-total">{tomanEn(total)}</span>
        </div>

        {doneCode ? (
          <div className="ok-note" role="status" style={{ marginTop: 18 }}>
            <p>
              Demo purchase recorded. Tracking code: <b>{doneCode}</b>
            </p>
            <p className="sub">
              This is a demo flow; no real payment happens and the code is stored only in this browser.
            </p>
            <button
              type="button"
              className="btn btn-line btn-mini"
              style={{ marginTop: 12 }}
              onClick={() => setDoneCode(null)}
            >
              Make another purchase
            </button>
          </div>
        ) : (
          <button type="submit" className="btn btn-accent" style={{ marginTop: 18 }}>
            Confirm purchase
          </button>
        )}
        <p className="form-hint" style={{ marginTop: 14 }}>
          Orders are stored only in this browser and never sent to the secretariat.
        </p>
      </form>

      {orders.length > 0 ? (
        <div className="orders">
          <p className="foot-title">Orders recorded in this browser</p>
          {orders.map((o) => (
            <div className="order-row" key={o.id}>
              <span className="order-code">{o.code}</span>
              <span className="order-meta">
                {o.tier} × {o.qty}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* ---------- quick questions ---------- */

export function FaqAccordion() {
  return (
    <Accordion
      items={faq.map((f) => ({ id: f.q, title: f.q, content: <p>{f.a}</p> }))}
      titleClass="faq-q"
      panelClass="faq-panel"
      itemClass="faq-item"
    />
  );
}

/* ---------- sponsor form ---------- */

export function SponsorForm() {
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [kind, setKind] = useState(contact.sponsorForm.kinds[0]);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);
  const [, setLeads] = useLocalStorage<Array<{ code: string }>>("rsh.sponsors", []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (company.trim().length < 2) errs.company = "Please enter the company or brand name.";
    if (!isEmail(email)) errs.email = "That email address doesn't look valid.";
    if (message.trim().length < 10) errs.message = "Write two or three sentences about the support you have in mind.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("RS", false);
    setLeads([{ code: c }]);
    setCode(c);
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>
          Your sponsorship request is recorded. Tracking code: <b>{code}</b>
        </p>
        <p className="sub">
          The secretariat replies within two business days. This is a demo flow and no real message is sent.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="Company or brand" error={errors.company} required>
        <input
          className="u-input"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          autoComplete="organization"
        />
      </Field>
      <Field label="Email" error={errors.email} required>
        <input
          className="u-input"
          type="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
      </Field>
      <Field label="Type of support">
        <select className="u-select" value={kind} onChange={(e) => setKind(e.target.value)}>
          {contact.sponsorForm.kinds.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </Field>
      <Field label="About the support you want" error={errors.message} required>
        <textarea className="u-textarea" value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      <button type="submit" className="btn btn-accent">
        Send sponsorship request
      </button>
      <p className="form-hint">
        This form is a demo; no real message is sent and the tracking code is stored only in this browser.
      </p>
    </form>
  );
}
