"use client";

/* Site-specific components for اقامتگاه بوتیک کاج‌ستان (client island). */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Menu, X, TreePine, ChevronLeft } from "lucide-react";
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
import { faNum, makeCode, nightsBetween, toman, useDemoList, type DemoEntry } from "@/lib/demo";
import { toFa } from "@/lib/fa";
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
  type GalleryPhoto,
  type Room,
} from "./content";

/* ---------- date / season helpers (client-side) ---------- */

const faDateFmt = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "UTC",
  year: "numeric",
  month: "long",
  day: "numeric",
});

function faDate(iso: string): string {
  try {
    return faDateFmt.format(new Date(iso + "T00:00:00Z"));
  } catch {
    return iso;
  }
}

/** شب پیک: ۲۰ تا ۲۵ اسفند و چهار روز نوروز، بر پایهٔ تقویم هجری شمسی. */
function isPeakNight(d: Date): boolean {
  try {
    const parts = new Intl.DateTimeFormat("en-u-ca-persian-nu-latn", {
      timeZone: "UTC",
      month: "numeric",
      day: "numeric",
    }).formatToParts(d);
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
    const m = get("month");
    const day = get("day");
    if (m === 12 && day >= 20 && day <= 25) return true;
    if (m === 1 && day <= 4) return true;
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
  return v
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[\s-]/g, "");
}

/* ---------- top bar ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const p = (pathname ?? "").replace(/\/+$/, "") + "/";
  const isActive = (href: string) => p === href || (href !== "/kajestan/" && p.startsWith(href));

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/kajestan/" className="brand">
          <TreePine size={20} aria-hidden="true" />
          {brand.short}
          <small>نمک‌آبرود</small>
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
          <Link href={reserveHref} className="nav-cta" onClick={() => setOpen(false)}>
            رزرو اتاق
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
            <DemoFooter siteName={brand.name} />
          </div>
        </div>
        <div>
          <p className="foot-title">صفحات</p>
          <div className="foot-links">
            {nav.map((n) => (
              <Link key={n.href} href={n.href}>
                {n.label}
              </Link>
            ))}
            <Link href={reserveHref}>رزرو اتاق</Link>
          </div>
        </div>
        <div>
          <p className="foot-title">پذیرش</p>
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
              رزرو اتاق
            </Link>
            <Link href="/kajestan/rooms/" className="btn btn-line">
              دیدن اتاق‌ها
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
          <span>ظرفیت {toFa(room.capacity)} نفر</span>
          <span>{room.size}</span>
          <span>{room.bed}</span>
          <span>چشم‌انداز {room.view}</span>
        </div>
        <p className="room-desc">{room.summary}</p>
        <p className="room-price">
          {room.priceLabel}
          <small>نرخ شبِ فصل عادی، شامل صبحانه</small>
        </p>
        <div className="room-actions">
          <ReserveRoomButton roomId={room.id}>رزرو این اتاق</ReserveRoomButton>
          {room.hasDetail ? (
            <Link href={room.slug} className="detail-link">
              جزئیات اتاق
              <ChevronLeft size={15} aria-hidden="true" />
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
      {children ?? "رزرو این اتاق"}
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
      <nav className="breadcrumb" aria-label="مسیر صفحه">
        <Link href="/kajestan/">خانه</Link>
        <span aria-hidden="true">/</span>
        <Link href="/kajestan/rooms/">اتاق‌ها</Link>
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
        <aside className="room-side" aria-label="مشخصات اتاق">
          <p className="kicker">نرخ شبانه</p>
          <p className="room-price">{room.priceLabel}</p>
          <dl className="spec-dl">
            <div>
              <dt>ظرفیت</dt>
              <dd>{toFa(room.capacity)} نفر</dd>
            </div>
            <div>
              <dt>متراژ</dt>
              <dd>{room.size}</dd>
            </div>
            <div>
              <dt>تخت</dt>
              <dd>{room.bed}</dd>
            </div>
            <div>
              <dt>چشم‌انداز</dt>
              <dd>{room.view}</dd>
            </div>
          </dl>
          <ul className="feature-list">
            {room.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <ReserveRoomButton roomId={room.id} />
          <p className="side-note">پذیرش از ساعت ۱۴:۰۰؛ لغو رزرو تا سه روز پیش از ورود بدون جریمه.</p>
        </aside>
      </div>

      <section>
        <h2>روایت اتاق</h2>
        <div className="story-cols">
          {room.story.map((s, i) => (
            <p key={i}>{s}</p>
          ))}
        </div>
      </section>

      <section>
        <h2>گالری اتاق</h2>
        <p style={{ color: "var(--muted-text)", margin: "6px 0 20px" }}>
          برای بزرگ‌نمایی روی هر تصویر بزنید.
        </p>
        <div className="detail-gallery">
          <Lightbox photos={room.gallery} />
        </div>
      </section>

      <section>
        <h2>سیاست‌ها</h2>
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
        <p style={{ marginBottom: 18 }}>اتاق بعدی را ببینید، یا همین امشب تاریخ‌تان را قطعی کنید.</p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link href="/kajestan/rooms/" className="btn btn-line">
            اتاق‌های دیگر
          </Link>
          <ReserveRoomButton roomId={room.id} className="btn-line">
            رزرو این اتاق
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
      label="رفاهیات اقامتگاه"
      listClass="tab-list"
      tabClass="tab-btn"
      activeClass="tab-on"
      panelClass="tab-panel"
    />
  );
}

/* ---------- gallery with category chips + shared lightbox ---------- */

export function GalleryExplorer() {
  const [cat, setCat] = useState<(typeof galleryCats)[number]>("همه");
  const list: GalleryPhoto[] = cat === "همه" ? galleryPhotos : galleryPhotos.filter((p) => p.cat === cat);

  return (
    <div>
      <div className="chips" role="group" aria-label="فیلتر دستهٔ عکس‌ها">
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
          <p style={{ color: "var(--muted-text)" }}>عکسی در این دسته نیست.</p>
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
        <p className="bk-empty">هنوز رزروی ثبت نکرده‌اید؛ رزروهای ثبت‌شده در همین مرورگر ذخیره می‌شوند.</p>
      ) : (
        items.map((e) => {
          const b = e as KajBooking;
          return (
            <div className="bk-row" key={b.id}>
              <span className="bk-code">{b.code}</span>
              <span className="bk-meta">
                {b.roomName} — {faDate(b.checkin)} تا {faDate(b.checkout)} ({faNum(b.nights)} شب)
              </span>
              <span className="bk-total">{toman(b.total)}</span>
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

  /* اتاق انتخاب‌شده از صفحات اتاق (localStorage handoff) */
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
    if (!room) errs.room = "یک اتاق انتخاب کنید.";
    if (!checkin) errs.checkin = "تاریخ ورود را انتخاب کنید.";
    if (!checkout) errs.checkout = "تاریخ خروج را انتخاب کنید.";
    if (checkin && checkout && (q === null || q.nights <= 0))
      errs.checkout = "تاریخ خروج باید بعد از تاریخ ورود باشد.";
    if (name.trim().length < 3) errs.name = "نام را کامل بنویسید.";
    if (!/^09\d{9}$/.test(normalizePhone(phone)))
      errs.phone = "شمارهٔ همراه یازده‌رقمی با ۰۹ وارد کنید.";
    if (!isEmail(email)) errs.email = "ایمیل معتبر نیست.";
    setErrors(errs);
    if (Object.keys(errs).length > 0 || !room || !q) return;

    const entry = bookings.add({
      code: makeCode("KJ"),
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
              <dt>اتاق</dt>
              <dd>{confirmed.roomName}</dd>
            </div>
            <div>
              <dt>مهمان</dt>
              <dd>{confirmed.name}</dd>
            </div>
            <div>
              <dt>ورود</dt>
              <dd>{faDate(confirmed.checkin)}</dd>
            </div>
            <div>
              <dt>خروج</dt>
              <dd>{faDate(confirmed.checkout)}</dd>
            </div>
            <div>
              <dt>شب‌ها</dt>
              <dd>{faNum(confirmed.nights)}</dd>
            </div>
            <div>
              <dt>مبلغ</dt>
              <dd>{toman(confirmed.total)}</dd>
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
              رزرو جدید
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
            <span className="step-no">۱</span>
            <h3>{reserveCopy.steps[0]}</h3>
          </div>
          <div role="radiogroup" aria-label="انتخاب اتاق">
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
                  ظرفیت {toFa(r.capacity)} نفر — {r.bed}
                </span>
                <span className="pick-price">{toman(r.price)}</span>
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
            <span className="step-no">۲</span>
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
              ? `${faNum(q.nights)} شب اقامت${q.peakNights > 0 ? ` — ${faNum(q.peakNights)} شب در فصل پیک` : ""}`
              : seasonNote}
          </p>
        </div>

        <div className="res-step">
          <div className="res-step-head">
            <span className="step-no">۳</span>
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
                          {toFa(i + 1)} نفر
                        </option>
                      ))
                    : <option value={2}>۲ نفر</option>}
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
              رزرو نمایشی است؛ مبلغی پرداخت نمی‌شود و فقط در همین مرورگر ذخیره می‌ماند.
            </p>
          </div>
        </div>
      </form>

      <aside className="res-summary" aria-label="خلاصهٔ رزرو">
        <h3>خلاصهٔ رزرو</h3>
        {room ? <p className="sum-room">{room.name}</p> : <p className="bk-meta">{reserveCopy.emptySummary}</p>}
        <dl className="sum-rows">
          <div>
            <dt>{reserveCopy.perNightLabel}</dt>
            <dd>{room ? toman(room.price) : "—"}</dd>
          </div>
          <div>
            <dt>تاریخ‌ها</dt>
            <dd>{checkin && checkout ? `${faDate(checkin)} تا ${faDate(checkout)}` : "—"}</dd>
          </div>
          <div>
            <dt>{reserveCopy.nightsLabel}</dt>
            <dd>{q ? `${faNum(q.nights)} شب` : "—"}</dd>
          </div>
          <div>
            <dt>{reserveCopy.peakLabel}</dt>
            <dd>{q ? (q.peakNights > 0 ? `${faNum(q.peakNights)} شب` : "ندارد") : "—"}</dd>
          </div>
          <div className="sum-total">
            <dt>{reserveCopy.totalLabel}</dt>
            <dd>{q ? toman(q.total) : "—"}</dd>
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
    if (name.trim().length < 3) errs.name = "نام را کامل بنویسید.";
    if (!isEmail(email)) errs.email = "ایمیل معتبر نیست.";
    if (message.trim().length < 15) errs.message = "چند جملهٔ بیشتر بنویسید تا دقیق پاسخ دهیم.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("KJ");
    setSent([{ code: c }]);
    setCode(c);
  };

  if (code) {
    return (
      <div className="confirm" role="status">
        <h3>پیام شما به پذیرش رسید</h3>
        <p className="code" style={{ fontSize: "1.6rem" }}>
          {code}
        </p>
        <p className="confirm-note">
          معمولاً تا یک روز پاسخ می‌دهیم؛ برای رسیدن سریع‌تر، تلفن پذیرش همیشه روشن است.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="res-form">
      <Field label="نام" error={errors.name} required>
        <input
          className="u-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
        />
      </Field>
      <Field label="ایمیل" error={errors.email} required>
        <input
          className="u-input"
          type="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
      </Field>
      <Field label="پیام" error={errors.message} required>
        <textarea
          className="u-textarea"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        ارسال پیام
      </button>
      <p style={{ color: "var(--muted-text)", fontSize: 12.5 }}>
        این فرم نمایشی است؛ پیام واقعی ارسال نمی‌شود.
      </p>
    </form>
  );
}
