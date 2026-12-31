"use client";

/* Site-specific components for کنفرانس رَشته (client island). */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { Menu, X, Plus, Minus } from "lucide-react";
import {
  Accordion,
  DemoFooter,
  FaNum,
  Field,
  Modal,
  Tabs,
  cn,
  isEmail,
  useLocalStorage,
} from "@/lib/ui";
import { makeCode, toFaDigits, toman, useCountdown, useDemoList } from "@/lib/demo";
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
  tracks,
  type Session,
  type Speaker,
  type Tier,
} from "./content";

/* ---------- top bar ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const norm = (p: string) => p.replace(/\/+$/, "") || "/";

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/reshteh-conf/" className="brand">
          رَشته<b>.</b>
        </Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-controls="rsh-nav"
          aria-label="باز و بسته کردن فهرست"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
        <nav
          id="rsh-nav"
          className={cn("nav-links", open && "open")}
          aria-label="فهرست اصلی کنفرانس"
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
          <Link href="/reshteh-conf/ticket/" className="nav-cta" onClick={() => setOpen(false)}>
            خرید تیکت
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
            کنفرانس رَشته<b>.</b>
          </p>
          <p style={{ color: "var(--muted)", fontSize: 14 }}>
            {brand.edition} — {brand.focus}
          </p>
          <p style={{ color: "var(--muted)", fontSize: 14 }}>
            {brand.dates} · {brand.place}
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
          <Link href="/reshteh-conf/ticket/">تیکت</Link>
        </div>
        <div>
          <p className="foot-title">دبیرخانه</p>
          <a href={`tel:${contact.phone.replace(/[^\d]/g, "")}`}>{contact.phone}</a>
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 6 }}>{contact.hours}</p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- شمارش معکوس تا کنفرانس ---------- */

export function Countdown() {
  const c = useCountdown(brand.datesISO);

  if (c.passed) {
    return (
      <div className="count">
        <div className="count-done" role="status">
          <span className="count-done-label">{hero.archive.label}</span>
          <p>{hero.archive.note}</p>
        </div>
        <Link href="/reshteh-conf/schedule/" className="btn btn-line btn-mini">
          مرور برنامهٔ دوره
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
      <span className="count-title">تا گشایش دروازه‌ها</span>
      <div className="count-cells" role="timer" aria-label="شمارش معکوس تا شروع کنفرانس">
        {cells.map((cell) => (
          <div className="count-cell" key={cell.u}>
            <span className="count-num">
              <FaNum>{String(cell.v).padStart(2, "0")}</FaNum>
            </span>
            <span className="count-unit">{cell.u}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- تایم‌لاین یک روز ---------- */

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
          aria-label={`جزئیات جلسه: ${s.title}`}
        >
          <span className="tl-time">{s.time}</span>
          <span>
            <span className="tl-title">{s.title}</span>
            <span className="tl-sp">{s.speaker}</span>
          </span>
          <span className="tl-hall">{`سالن ${s.hall}`}</span>
          <span className="tl-track">{s.track}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------- برنامه: تب روزها + مودال جلسه ---------- */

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
              {`ساعات برنامهٔ این روز: ${d.hours} — برای دیدن جزئیات هر جلسه، همان ردیف را باز کنید.`}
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
        label="روزهای کنفرانس"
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
            <span className="s-spec">{`سالن ${s.hall}`}</span>
            <span className="s-spec">{s.track}</span>
            <span className="s-spec">{`سطح: ${s.level}`}</span>
          </div>
          <p className="s-modal-abs">{s.abs}</p>
          <p style={{ marginTop: 12, fontSize: 14.5, color: "var(--muted)" }}>
            سخنران: <b style={{ color: "var(--ink)", fontWeight: 500 }}>{s.speaker}</b>
          </p>
          <div className="s-modal-foot">
            {s.href ? (
              <Link href={s.href} className="s-modal-link">
                صفحهٔ کامل این جلسه
              </Link>
            ) : null}
            <span className="s-modal-hint">Esc برای بستن</span>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

/* ---------- فیلتر سخنران‌ها بر پایهٔ محور ---------- */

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
          <span>حضور در جلسه‌های مرکب و کارگاه‌ها</span>
        )}
      </div>
    </div>
  );
}

export function SpeakerList() {
  const [track, setTrack] = useState<(typeof tracks)[number] | "همه">("همه");
  const list = speakersOfTrack(track);

  return (
    <div>
      <div className="chips" role="group" aria-label="فیلتر سخنران‌ها بر پایهٔ محور">
        {(["همه", ...tracks] as const).map((t) => (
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
        <b>
          <FaNum>{list.length}</FaNum>
        </b>{" "}
        سخنران در این محور
      </p>
      <div className="sp-list">
        {list.map((sp) => (
          <SpeakerRow key={sp.name} sp={sp} />
        ))}
      </div>
    </div>
  );
}

/* ---------- تیکت: انتخاب ردیف → تعداد → جمع → فرم ---------- */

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
    if (name.trim().length < 3) errs.name = "نام خریدار را کامل بنویسید.";
    if (!isEmail(email)) errs.email = "ایمیل معتبر نیست.";
    if (qty < tier.minQty) errs.qty = `بلیت ${tier.name} حداقل ${toFaDigits(tier.minQty)} عدد است.`;
    if (qty > tier.maxQty) errs.qty = `سقف خرید بلیت ${tier.name} ${toFaDigits(tier.maxQty)} عدد است.`;
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const entry = add({ code: makeCode("RS"), tier: tier.name, qty });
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
      <h2>تکمیل خرید نمایشی</h2>
      <p className="form-hint" style={{ marginTop: 4 }}>
        ردیف بلیت را انتخاب کنید، تعداد را تعیین کنید و جمع را ببینید؛ پرداخت واقعی در کار نیست.
      </p>

      <form onSubmit={submit} noValidate style={{ marginTop: 20 }}>
        <div className="buy-grid">
          <Field label="ردیف بلیت">
            <select
              className="u-select"
              value={tierId}
              onChange={(e) => pickTier(tiers.find((t) => t.id === (e.target.value as Tier["id"])) ?? tiers[1])}
            >
              {tiers.map((t) => (
                <option key={t.id} value={t.id}>
                  {`${t.name} — ${toman(t.price)} برای هر ${t.unit}`}
                </option>
              ))}
            </select>
          </Field>

          <Field label="تعداد" error={errors.qty}>
            <div className="qty">
              <button
                type="button"
                aria-label="کاهش تعداد"
                disabled={qty <= tier.minQty}
                onClick={() => setQty((q) => Math.max(tier.minQty, q - 1))}
              >
                <Minus size={16} aria-hidden="true" />
              </button>
              <span className="qty-value" aria-live="polite">
                <FaNum>{qty}</FaNum>
              </span>
              <button
                type="button"
                aria-label="افزایش تعداد"
                disabled={qty >= tier.maxQty}
                onClick={() => setQty((q) => Math.min(tier.maxQty, q + 1))}
              >
                <Plus size={16} aria-hidden="true" />
              </button>
            </div>
          </Field>

          <Field label="نام خریدار" error={errors.name} required>
            <input className="u-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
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
        </div>

        <div className="buy-summary">
          <span style={{ color: "var(--muted)", fontSize: 14 }}>
            جمع سفارش: {tier.name} × <FaNum>{qty}</FaNum>
          </span>
          <span className="buy-total">{toman(total)}</span>
        </div>

        {doneCode ? (
          <div className="ok-note" role="status" style={{ marginTop: 18 }}>
            <p>
              خرید نمایشی ثبت شد. کد پیگیری: <b>{doneCode}</b>
            </p>
            <p className="sub">
              این جریان نمایشی است؛ پرداخت واقعی انجام نمی‌شود و کد فقط در همین مرورگر ذخیره می‌شود.
            </p>
            <button
              type="button"
              className="btn btn-line btn-mini"
              style={{ marginTop: 12 }}
              onClick={() => setDoneCode(null)}
            >
              ثبت خرید دیگر
            </button>
          </div>
        ) : (
          <button type="submit" className="btn btn-accent" style={{ marginTop: 18 }}>
            ثبت خرید
          </button>
        )}
        <p className="form-hint" style={{ marginTop: 14 }}>
          سفارش‌ها فقط در همین مرورگر ذخیره می‌شوند و به دبیرخانه ارسال نمی‌شوند.
        </p>
      </form>

      {orders.length > 0 ? (
        <div className="orders">
          <p className="foot-title">سفارش‌های ثبت‌شده در این مرورگر</p>
          {orders.map((o) => (
            <div className="order-row" key={o.id}>
              <span className="order-code">{o.code}</span>
              <span className="order-meta">
                {o.tier} × <FaNum>{o.qty}</FaNum>
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* ---------- پرسش‌های کوتاه ---------- */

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

/* ---------- فرم حامی‌ها ---------- */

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
    if (company.trim().length < 2) errs.company = "نام شرکت یا برند را بنویسید.";
    if (!isEmail(email)) errs.email = "ایمیل معتبر نیست.";
    if (message.trim().length < 10) errs.message = "دو سه جمله دربارهٔ نوع حمایت موردنظر بنویسید.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("RS");
    setLeads([{ code: c }]);
    setCode(c);
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>
          درخواست حمایت شما ثبت شد. کد پیگیری: <b>{code}</b>
        </p>
        <p className="sub">
          دبیرخانه تا دو روز کاری پاسخ می‌دهد. این جریان نمایشی است و پیام واقعی ارسال نمی‌شود.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="نام شرکت یا برند" error={errors.company} required>
        <input
          className="u-input"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          autoComplete="organization"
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
      <Field label="نوع حمایت">
        <select className="u-select" value={kind} onChange={(e) => setKind(e.target.value)}>
          {contact.sponsorForm.kinds.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </Field>
      <Field label="دربارهٔ حمایت موردنظر" error={errors.message} required>
        <textarea className="u-textarea" value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      <button type="submit" className="btn btn-accent">
        ارسال درخواست حمایت
      </button>
      <p className="form-hint">
        این فرم نمایشی است؛ پیام واقعی ارسال نمی‌شود و کد پیگیری فقط در همین مرورگر ذخیره می‌شود.
      </p>
    </form>
  );
}
