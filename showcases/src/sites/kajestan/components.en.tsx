"use client";

/* Site-specific components for Kajestan Boutique Lodge (client island, English). */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Menu, X, TreePine, ChevronRight } from "lucide-react";
import {
  Accordion,
  DemoFooter,
  Field,
  isEmail,
  Lightbox,
  Tabs,
  useLocalStorage,
  cn,
  type TabItem,
} from "@/lib/ui";
import { makeCode, nightsBetween, useDemoList, type DemoEntry } from "@/lib/demo";
import {
  amenities,
  brand,
  contact,
  galleryCats,
  galleryPhotos,
  hero,
  nav,
  policies,
  reserveCopy,
  reserveHref,
  rooms,
  seasonNote,
  tomanEn,
  type GalleryPhoto,
  type Room,
} from "./content.en";

/* ---------- date / season helpers (client-side) ---------- */

const enDateFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  year: "numeric",
  month: "long",
  day: "numeric",
});

function enDate(iso: string): string {
  try {
    return enDateFmt.format(new Date(iso + "T00:00:00Z"));
  } catch {
    return iso;
  }
}

const enNum = (n: number): string => n.toLocaleString("en-US");

function nightsWord(n: number): string {
  return `${enNum(n)} night${n === 1 ? "" : "s"}`;
}

/** Peak night: 10–15 March plus the four Nowruz nights of 21–24 March —
 * the Gregorian equivalent of the Persian 20–25 Esfand and 1–4 Farvardin window. */
function isPeakNight(d: Date): boolean {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "UTC",
      month: "numeric",
      day: "numeric",
    }).formatToParts(d);
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
    const m = get("month");
    const day = get("day");
    if (m === 3 && day >= 10 && day <= 15) return true;
    if (m === 3 && day >= 21 && day <= 24) return true;
    return false;
  } catch {
    return false;
  }
}

type Quote = { nights: number; peakNights: number; total: number };

function quoteFor(room: Room, from: string, to: string): Quote | null {
  const nights = nightsBetween(from, to);
  if (nights <= 0) return null;
  let peakNights = 0;
  let total = 0;
  const start = new Date(from + "T00:00:00Z");
  for (let i = 0; i < nights; i++) {
    const d = new Date(start.getTime() + i * 86400000);
    const peak = isPeakNight(d);
    if (peak) peakNights++;
    total += Math.round(room.price * (peak ? 1.35 : 1));
  }
  return { nights, peakNights, total };
}

function normalizePhone(v: string): string {
  return v.replace(/[\s-]/g, "");
}

/* ---------- top bar ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const p = (pathname ?? "").replace(/\/+$/, "") + "/";
  const isActive = (href: string) =>
    p === href || (href !== "/en/kajestan/" && p.startsWith(href));

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/en/kajestan/" className="brand">
          <TreePine size={20} aria-hidden="true" />
          {brand.short}
          <small>Namak Abrud</small>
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
        <nav className={cn("nav-links", open && "open")} aria-label="Main navigation">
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
          <Link href={reserveHref} className="nav-cta" onClick={() => setOpen(false)}>
            Reserve a room
          </Link>
        </nav>
      </div>
    </header>
  );
}

/* ---------- footer ---------- */

export function SiteFooter() {
  return (
    <footer className="site-foot">
      <div className="u-container foot-grid">
        <div>
          <p className="foot-title">{brand.name}</p>
          <p className="foot-about">{brand.tagline}</p>
          <div style={{ marginTop: 18 }}>
            <DemoFooter siteName={brand.name} lang="en" />
          </div>
        </div>
        <div>
          <p className="foot-title">Pages</p>
          <div className="foot-links">
            {nav.map((n) => (
              <Link key={n.href} href={n.href}>
                {n.label}
              </Link>
            ))}
            <Link href={reserveHref}>Reserve a room</Link>
          </div>
        </div>
        <div>
          <p className="foot-title">Reception</p>
          <div className="foot-links">
            <a href="tel:+981144263310">{contact.phone}</a>
            <a href="tel:+989113452760">{contact.mobile}</a>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
          </div>
          <p className="foot-meta">{contact.reception}</p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- home hero ---------- */

export function Hero() {
  return (
    <>
      <div className="hero-media">
        <img src={hero.image.src} alt={hero.image.alt} width={1344} height={768} />
        <p className="hero-caption">{hero.caption}</p>
      </div>
      <div className="u-container">
        <div className="hero-card">
          <p className="kicker">{hero.kicker}</p>
          <h1>
            {hero.title[0]}
            <br />
            {hero.title[1]}
          </h1>
          <p className="lead">{hero.lead}</p>
          <div className="hero-meta">
            {hero.meta.map((m) => (
              <span key={m}>{m}</span>
            ))}
          </div>
          <div className="hero-actions">
            <Link href={reserveHref} className="btn btn-solid">
              Reserve a room
            </Link>
            <Link href="/en/kajestan/rooms/" className="btn btn-line">
              View the rooms
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------- room cards (horizontal, 60/40) ---------- */

function RoomCard({ room, flip }: { room: Room; flip?: boolean }) {
  return (
    <article className={cn("room-card", flip && "flip")}>
      <div className="room-media">
        <img
          src={room.image.src}
          alt={room.image.alt}
          width={room.image.width}
          height={room.image.height}
          loading="lazy"
        />
      </div>
      <div className="room-body">
        <h3>{room.name}</h3>
        <div className="room-meta">
          <span>Sleeps {room.capacity}</span>
          <span>{room.size}</span>
          <span>{room.bed}</span>
          <span>Overlooking {room.view}</span>
        </div>
        <p className="room-desc">{room.summary}</p>
        <p className="room-price">
          {room.priceLabel}
          <small>Regular-season nightly rate, breakfast included</small>
        </p>
        <div className="room-actions">
          <ReserveRoomButton roomId={room.id}>Reserve this room</ReserveRoomButton>
          {room.hasDetail ? (
            <Link href={room.slug} className="detail-link">
              Room details
              <ChevronRight size={15} aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function RoomCards({ list }: { list: Room[] }) {
  return (
    <div>
      {list.map((r, i) => (
        <RoomCard key={r.id} room={r} flip={i % 2 === 1} />
      ))}
    </div>
  );
}

/* ---------- reserve handoff (localStorage pick) ---------- */

export function ReserveRoomButton({
  roomId,
  className,
  children,
}: {
  roomId: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <Link
      href={reserveHref}
      className={cn("btn", "btn-solid", className)}
      onClick={() => {
        try {
          window.localStorage.setItem("kaj.pick", roomId);
        } catch {
          /* ignore */
        }
      }}
    >
      {children ?? "Reserve this room"}
    </Link>
  );
}

/* ---------- room detail ---------- */

export function RoomDetail({ room }: { room: Room }) {
  const policyItems = policies.map((p) => ({
    id: p.id,
    title: p.title,
    content: <p>{p.text}</p>,
  }));

  return (
    <article className="u-container detail-page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/en/kajestan/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href="/en/kajestan/rooms/">Rooms</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{room.name}</span>
      </nav>

      <div className="detail-top">
        <figure>
          <img
            src={room.image.src}
            alt={room.image.alt}
            width={room.image.width}
            height={room.image.height}
          />
          <figcaption>{room.summary}</figcaption>
        </figure>
        <aside className="room-side" aria-label="Room specifications">
          <p className="kicker">Nightly rate</p>
          <p className="room-price">{room.priceLabel}</p>
          <dl className="spec-dl">
            <div>
              <dt>Capacity</dt>
              <dd>{room.capacity} guests</dd>
            </div>
            <div>
              <dt>Size</dt>
              <dd>{room.size}</dd>
            </div>
            <div>
              <dt>Bed</dt>
              <dd>{room.bed}</dd>
            </div>
            <div>
              <dt>View</dt>
              <dd>{room.view}</dd>
            </div>
          </dl>
          <ul className="feature-list">
            {room.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <ReserveRoomButton roomId={room.id} />
          <p className="side-note">Check-in from 14:00; cancel up to three days before arrival at no charge.</p>
        </aside>
      </div>

      <section>
        <h2>About this room</h2>
        <div className="story-cols">
          {room.story.map((s, i) => (
            <p key={i}>{s}</p>
          ))}
        </div>
      </section>

      <section>
        <h2>Room gallery</h2>
        <p style={{ color: "var(--muted-text)", margin: "6px 0 20px" }}>
          Tap any photo to enlarge it.
        </p>
        <div className="detail-gallery">
          <Lightbox photos={room.gallery} />
        </div>
      </section>

      <section>
        <h2>Policies</h2>
        <div style={{ marginTop: 18 }}>
          <Accordion
            items={policyItems}
            titleClass="acc-btn"
            panelClass="acc-panel"
            itemClass="acc-item"
            defaultOpen="vurud"
          />
        </div>
      </section>

      <section>
        <p style={{ marginBottom: 18 }}>Browse the next room, or lock in your dates tonight.</p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link href="/en/kajestan/rooms/" className="btn btn-line">
            All rooms
          </Link>
          <ReserveRoomButton roomId={room.id} className="btn-line">
            Reserve this room
          </ReserveRoomButton>
        </div>
      </section>
    </article>
  );
}

/* ---------- amenities tabs ---------- */

export function AmenitiesTabs() {
  const items: TabItem[] = amenities.map((a) => ({
    id: a.id,
    label: a.label,
    content: (
      <div className="tab-panel-grid">
        <img
          src={a.image.src}
          alt={a.image.alt}
          loading="lazy"
          width={a.image.width}
          height={a.image.height}
        />
        <div>
          <p>{a.text}</p>
          <dl className="hours-table">
            {a.hours.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    ),
  }));

  return (
    <Tabs
      items={items}
      label="Lodge amenities"
      listClass="tab-list"
      tabClass="tab-btn"
      activeClass="tab-on"
      panelClass="tab-panel"
    />
  );
}

/* ---------- gallery with category chips + shared lightbox ---------- */

export function GalleryExplorer() {
  const [cat, setCat] = useState<(typeof galleryCats)[number]>("All");
  const list: GalleryPhoto[] = cat === "All" ? galleryPhotos : galleryPhotos.filter((p) => p.cat === cat);

  return (
    <div>
      <div className="chips" role="group" aria-label="Filter photos by category">
        {galleryCats.map((c) => (
          <button
            key={c}
            type="button"
            className="chip"
            aria-pressed={cat === c}
            onClick={() => setCat(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {list.length === 0 ? (
          <p style={{ color: "var(--muted-text)" }}>No photos in this category.</p>
        ) : (
          <Lightbox photos={list} />
        )}
      </div>
    </div>
  );
}

/* ---------- reservation flow ---------- */

type KajBooking = DemoEntry & {
  roomId: string;
  roomName: string;
  checkin: string;
  checkout: string;
  nights: number;
  peakNights: number;
  guests: number;
  name: string;
  phone: string;
  email: string;
  total: number;
};

function MyBookings({
  items,
  onRemove,
  ready,
}: {
  items: DemoEntry[];
  onRemove: (id: string) => void;
  ready: boolean;
}) {
  if (!ready) return null;
  return (
    <section style={{ marginTop: 44 }} aria-live="polite">
      <h2>{reserveCopy.myBookingsTitle}</h2>
      {items.length === 0 ? (
        <p className="bk-empty">
          You haven't made a reservation yet; confirmed reservations are stored in this browser.
        </p>
      ) : (
        items.map((e) => {
          const b = e as KajBooking;
          return (
            <div className="bk-row" key={b.id}>
              <span className="bk-code">{b.code}</span>
              <span className="bk-meta">
                {b.roomName} — {enDate(b.checkin)} to {enDate(b.checkout)} (
                {nightsWord(b.nights)})
              </span>
              <span className="bk-total">{tomanEn(b.total)}</span>
              <button type="button" className="btn btn-ghost" onClick={() => onRemove(b.id)}>
                {reserveCopy.cancelLabel}
              </button>
            </div>
          );
        })
      )}
    </section>
  );
}

export function ReserveFlow() {
  const [roomId, setRoomId] = useState<string | null>(null);
  const [checkin, setCheckin] = useState("");
  const [checkout, setCheckout] = useState("");
  const [guests, setGuests] = useState(2);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmed, setConfirmed] = useState<KajBooking | null>(null);
  const bookings = useDemoList("kaj.bookings");

  /* Room picked on a room page (localStorage handoff) */
  useEffect(() => {
    try {
      const pick = window.localStorage.getItem("kaj.pick");
      if (pick && rooms.some((r) => r.id === pick)) setRoomId(pick);
      window.localStorage.removeItem("kaj.pick");
    } catch {
      /* ignore */
    }
  }, []);

  const room = rooms.find((r) => r.id === roomId) ?? null;
  const q = room ? quoteFor(room, checkin, checkout) : null;

  const pickRoom = (id: string) => {
    setRoomId(id);
    const r = rooms.find((x) => x.id === id);
    if (r && guests > r.capacity) setGuests(r.capacity);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!room) errs.room = "Choose a room first.";
    if (!checkin) errs.checkin = "Pick a check-in date.";
    if (!checkout) errs.checkout = "Pick a check-out date.";
    if (checkin && checkout && (q === null || q.nights <= 0))
      errs.checkout = "Check-out must be after check-in.";
    if (name.trim().length < 3) errs.name = "Please write your full name.";
    if (!/^09\d{9}$/.test(normalizePhone(phone)))
      errs.phone = "Enter an 11-digit mobile number starting with 09.";
    if (!isEmail(email)) errs.email = "That email address doesn't look right.";
    setErrors(errs);
    if (Object.keys(errs).length > 0 || !room || !q) return;

    const entry = bookings.add({
      code: makeCode("KJ", false),
      roomId: room.id,
      roomName: room.name,
      checkin,
      checkout,
      nights: q.nights,
      peakNights: q.peakNights,
      guests,
      name: name.trim(),
      phone: normalizePhone(phone),
      email: email.trim(),
      total: q.total,
    }) as KajBooking;
    setConfirmed(entry);
    window.scrollTo({ top: 0 });
  };

  if (confirmed) {
    return (
      <div>
        <div className="confirm" role="status">
          <h2>{reserveCopy.confirmTitle}</h2>
          <p className="code">{confirmed.code}</p>
          <dl>
            <div>
              <dt>Room</dt>
              <dd>{confirmed.roomName}</dd>
            </div>
            <div>
              <dt>Guest</dt>
              <dd>{confirmed.name}</dd>
            </div>
            <div>
              <dt>Check-in</dt>
              <dd>{enDate(confirmed.checkin)}</dd>
            </div>
            <div>
              <dt>Check-out</dt>
              <dd>{enDate(confirmed.checkout)}</dd>
            </div>
            <div>
              <dt>Nights</dt>
              <dd>{enNum(confirmed.nights)}</dd>
            </div>
            <div>
              <dt>Total</dt>
              <dd>{tomanEn(confirmed.total)}</dd>
            </div>
          </dl>
          <p className="confirm-note">{reserveCopy.confirmNote}</p>
          <div style={{ marginTop: 18 }}>
            <button
              type="button"
              className="btn btn-line"
              onClick={() => {
                setConfirmed(null);
                setErrors({});
              }}
            >
              New reservation
            </button>
          </div>
        </div>
        <MyBookings items={bookings.items} onRemove={bookings.remove} ready={bookings.ready} />
      </div>
    );
  }

  return (
    <>
      <div className="res-grid">
      <form onSubmit={submit} noValidate>
        <div className="res-step">
          <div className="res-step-head">
            <span className="step-no">1</span>
            <h3>{reserveCopy.steps[0]}</h3>
          </div>
          <div role="radiogroup" aria-label="Choose a room">
            {rooms.map((r) => (
              <label key={r.id} className="room-pick">
                <input
                  type="radio"
                  name="room-pick"
                  value={r.id}
                  checked={roomId === r.id}
                  onChange={() => pickRoom(r.id)}
                />
                <span className="pick-name">{r.name}</span>
                <span className="pick-meta">
                  Sleeps {r.capacity} — {r.bed}
                </span>
                <span className="pick-price">{tomanEn(r.price)}</span>
              </label>
            ))}
          </div>
          {errors.room ? (
            <p className="res-errors" role="alert">
              {errors.room}
            </p>
          ) : null}
        </div>

        <div className="res-step">
          <div className="res-step-head">
            <span className="step-no">2</span>
            <h3>{reserveCopy.steps[1]}</h3>
          </div>
          <div className="date-row">
            <Field label={reserveCopy.checkinLabel} error={errors.checkin} required>
              <input
                className="u-input"
                type="date"
                value={checkin}
                onChange={(e) => setCheckin(e.target.value)}
              />
            </Field>
            <Field label={reserveCopy.checkoutLabel} error={errors.checkout} required>
              <input
                className="u-input"
                type="date"
                value={checkout}
                onChange={(e) => setCheckout(e.target.value)}
              />
            </Field>
          </div>
          <p aria-live="polite" style={{ marginTop: 12, fontSize: 13.5, color: "var(--muted-text)" }}>
            {q
              ? `${nightsWord(q.nights)} in total${
                  q.peakNights > 0 ? ` — ${nightsWord(q.peakNights)} at peak rate` : ""
                }`
              : seasonNote}
          </p>
        </div>

        <div className="res-step">
          <div className="res-step-head">
            <span className="step-no">3</span>
            <h3>{reserveCopy.steps[2]}</h3>
          </div>
          <div className="res-form">
            <div className="two-col">
              <Field label={reserveCopy.nameField} error={errors.name} required>
                <input
                  className="u-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
              </Field>
              <Field label={reserveCopy.guestsLabel} required>
                <select
                  className="u-select"
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                >
                  {room
                    ? Array.from({ length: room.capacity }, (_, i) => (
                        <option key={i + 1} value={i + 1}>
                          {i + 1} guest{i === 0 ? "" : "s"}
                        </option>
                      ))
                    : <option value={2}>2 guests</option>}
                </select>
              </Field>
            </div>
            <div className="two-col">
              <Field label={reserveCopy.phoneField} error={errors.phone} required>
                <input
                  className="u-input"
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                  placeholder="09xxxxxxxxx"
                />
              </Field>
              <Field label={reserveCopy.emailField} error={errors.email} required>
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
            <Field label={reserveCopy.noteField}>
              <textarea
                className="u-textarea"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                aria-describedby="note-hint"
              />
              <span id="note-hint" style={{ fontSize: 12, color: "var(--muted-text)" }}>
                {reserveCopy.noteHint}
              </span>
            </Field>
            <button type="submit" className="btn btn-solid">
              {reserveCopy.submitLabel}
            </button>
            <p style={{ color: "var(--muted-text)", fontSize: 12.5 }}>
              This is a demo reservation; nothing is charged and it stays in this browser only.
            </p>
          </div>
        </div>
      </form>

      <aside className="res-summary" aria-label="Reservation summary">
        <h3>Reservation summary</h3>
        {room ? <p className="sum-room">{room.name}</p> : <p className="bk-meta">{reserveCopy.emptySummary}</p>}
        <dl className="sum-rows">
          <div>
            <dt>{reserveCopy.perNightLabel}</dt>
            <dd>{room ? tomanEn(room.price) : "—"}</dd>
          </div>
          <div>
            <dt>Dates</dt>
            <dd>{checkin && checkout ? `${enDate(checkin)} to ${enDate(checkout)}` : "—"}</dd>
          </div>
          <div>
            <dt>{reserveCopy.nightsLabel}</dt>
            <dd>{q ? nightsWord(q.nights) : "—"}</dd>
          </div>
          <div>
            <dt>{reserveCopy.peakLabel}</dt>
            <dd>{q ? (q.peakNights > 0 ? nightsWord(q.peakNights) : "None") : "—"}</dd>
          </div>
          <div className="sum-total">
            <dt>{reserveCopy.totalLabel}</dt>
            <dd>{q ? tomanEn(q.total) : "—"}</dd>
          </div>
        </dl>
        <p className="sum-note">{seasonNote}</p>
      </aside>
    </div>
    <MyBookings items={bookings.items} onRemove={bookings.remove} ready={bookings.ready} />
    </>
  );
}

/* ---------- contact form ---------- */

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);
  const [, setSent] = useLocalStorage<Array<{ code: string }>>("kaj.messages", []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 3) errs.name = "Please write your full name.";
    if (!isEmail(email)) errs.email = "That email address doesn't look right.";
    if (message.trim().length < 15) errs.message = "A few more sentences, so we can answer precisely.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("KJ", false);
    setSent([{ code: c }]);
    setCode(c);
  };

  if (code) {
    return (
      <div className="confirm" role="status">
        <h3>Your message reached reception</h3>
        <p className="code" style={{ fontSize: "1.6rem" }}>
          {code}
        </p>
        <p className="confirm-note">
          We usually reply within a day; for a faster answer, the reception phone is always on.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="res-form">
      <Field label="Name" error={errors.name} required>
        <input
          className="u-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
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
      <p style={{ color: "var(--muted-text)", fontSize: 12.5 }}>
        This form is a demo; no real message is sent.
      </p>
    </form>
  );
}
