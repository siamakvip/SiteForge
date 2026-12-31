"use client";

/* Site-specific components for استودیو حرکت (client island). */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Menu, X } from "lucide-react";
import { DemoFooter, Field, Reveal, Tabs, cn, useLocalStorage } from "@/lib/ui";
import { faNum, makeCode, toFaDigits, toman, useDemoList, type DemoEntry } from "@/lib/demo";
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
  trialTimes,
  type ClassLevel,
  type ClassType,
  type Slot,
} from "./content";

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
    return path === h || (h !== "/harakaat" && path.startsWith(h + "/"));
  };

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/harakaat/" className="brand" aria-label="استودیو حرکت — خانه">
          {brand.short}
          <span className="brand-mark" aria-hidden="true" />
        </Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-label={open ? "بستن فهرست" : "باز کردن فهرست"}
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
          <Link href="/harakaat/contact/" className="nav-cta" onClick={() => setOpen(false)}>
            جلسهٔ آزمایشی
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
            {brand.tagline} کلاس‌های گروهی ۴۵ دقیقه‌ای قوت، هوازی و موبیلیتی برای شاغلان، در سعادت‌آباد.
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
          <Link href="/harakaat/contact/">جلسهٔ آزمایشی</Link>
        </div>
        <div>
          <p className="foot-title">تماس</p>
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
          <span>هفت روز در هفته</span>
        </figcaption>
      </figure>
    </div>
  );
}

/* ---------- class index with نوع/سطح filters ---------- */

export function ClassIndex() {
  const [type, setType] = useState<"همه" | ClassType>("همه");
  const [level, setLevel] = useState<"همه" | ClassLevel>("همه");
  const list = classes.filter(
    (c) => (type === "همه" || c.type === type) && (level === "همه" || c.level === level),
  );

  return (
    <div>
      <div className="chips" role="group" aria-label="فیلتر نوع کلاس">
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
      <div className="chips" role="group" aria-label="فیلتر سطح کلاس">
        {classLevels.map((l) => (
          <button
            key={l}
            type="button"
            className="chip"
            aria-pressed={level === l}
            onClick={() => setLevel(l)}
          >
            {l === "همه" ? "همهٔ سطوح" : l}
          </button>
        ))}
      </div>
      <p className="fcount" aria-live="polite">
        <b>{faNum(list.length)}</b> کلاس از {faNum(classes.length)} کلاس
      </p>

      {list.length === 0 ? (
        <div className="empty-note">
          <p>با این ترکیبِ نوع و سطح، فعلاً کلاسی نداریم.</p>
          <button
            type="button"
            className="btn btn-line btn-mini"
            onClick={() => {
              setType("همه");
              setLevel("همه");
            }}
          >
            حذف فیلترها
          </button>
          <Link href="/harakaat/schedule/" className="sec-link">
            دیدن برنامهٔ هفتگی
          </Link>
        </div>
      ) : (
        <div aria-live="polite">
          {list.map((c, i) => (
            <Reveal key={c.id} delay={i * 30}>
              <div className="crow">
                <span className="crow-idx">{toFaDigits(String(i + 1).padStart(2, "0"))}</span>
                <div>
                  <p className="crow-name">{c.name}</p>
                  <p className="crow-focus">{c.focus}</p>
                </div>
                <div className="crow-meta">
                  <span>
                    {c.type} — مربی {c.coach}
                  </span>
                  <span className="dots">
                    <span className="dotset" role="img" aria-label={`سطح ${c.level}`}>
                      {levelOrder.map((l, li) => (
                        <i key={l} className={li <= levelOrder.indexOf(c.level) ? "dot on" : "dot"} />
                      ))}
                    </span>
                    {c.level} · {faNum(slotCountFor(c.name))} شیفته در هفته
                  </span>
                </div>
                <div className="crow-action">
                  {c.detailHref ? (
                    <Link href={c.detailHref} className="crow-link">
                      ساختار جلسه
                    </Link>
                  ) : (
                    <Link href="/harakaat/schedule/" className="sec-link">
                      روزهای برگزاری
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
            <th scope="col">ساعت</th>
            <th scope="col">کلاس</th>
            <th scope="col">مربی</th>
            <th scope="col">سالن</th>
            <th scope="col">ظرفیت</th>
            <th scope="col">رزرو</th>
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
                    <span className="badge-full">تکمیل</span>
                  ) : (
                    <span>
                      {faNum(rem)} از {faNum(slot.cap)} جا
                    </span>
                  )}
                </td>
                <td>
                  {booked ? (
                    <span className="booked-tag">رزرو شد</span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-solid btn-mini"
                      disabled={full}
                      onClick={() => onReserve(slot)}
                      aria-label={`رزرو کلاس ${slot.className} روز ${slot.day} ساعت ${slot.time}`}
                    >
                      رزرو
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
      code: makeCode("HK"),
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
        label="روزهای هفته"
        listClass="daytabs"
        tabClass="daytab"
        activeClass="daytab-on"
      />

      <div style={{ marginTop: 44 }}>
        <h2>رزروهای من</h2>
        {bookings.length === 0 ? (
          <p className="bk-meta" style={{ marginTop: 10 }}>
            رزرو فعالی ندارید؛ اسلات‌های بالای همین صفحه را می‌توانید همین حالا رزرو کنید.
          </p>
        ) : (
          <div style={{ marginTop: 10 }}>
            {bookings.map((b) => (
              <div className="bk-row" key={b.id}>
                <div>
                  <b className="bk-code">{b.code}</b>
                  <span className="bk-meta">
                    {" "}
                    — {b.day}، ساعت {b.time} — {b.className}
                  </span>
                </div>
                <button type="button" className="btn btn-line btn-mini" onClick={() => cancel(b)}>
                  لغو رزرو
                </button>
              </div>
            ))}
          </div>
        )}
        <p className="form-hint" style={{ marginTop: 12 }}>
          رزروها فقط در همین مرورگر ذخیره می‌شوند و به استودیو ارسال نمی‌شوند.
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
              <th scope="col">مقایسهٔ پلن‌ها</th>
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
              <td>هزینهٔ ماهانه</td>
              {plans.map((p) => (
                <td key={p.id} className="plan-price">
                  {toman(p.price)}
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
              <td>انتخاب پلن</td>
              {plans.map((p) => (
                <td key={p.id}>
                  <div className="plan-sel">
                    <button
                      type="button"
                      className={selected?.id === p.id ? "btn btn-line btn-mini" : "btn btn-solid btn-mini"}
                      aria-pressed={selected?.id === p.id}
                      onClick={() => setSelected({ id: p.id, name: p.name })}
                    >
                      {selected?.id === p.id ? "انتخاب شد" : "انتخاب"}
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
            پلن «{selected.name}» انتخاب شد؛ در فرم جلسهٔ آزمایشی به‌صورت خودکار پیش‌پر می‌شود.
          </p>
          <p className="ok-sub">
            <Link href="/harakaat/contact/" className="sec-link">
              رفتن به فرم جلسهٔ آزمایشی
            </Link>
          </p>
        </div>
      ) : (
        <p className="tbl-note" style={{ marginTop: 16 }}>
          پلن انتخابی در فرم جلسهٔ آزمایشی پیش‌پر می‌شود؛ پرداخت بعد از جلسهٔ ارزیابی انجام می‌گیرد و
          قیمت‌ها هر فصل بازبینی می‌شوند.
        </p>
      )}
    </div>
  );
}

/* ---------- trial session form ---------- */

const NO_PLAN = "بدون پلن — فقط جلسهٔ آزمایشی";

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

  const toLatinDigits = (v: string) =>
    v.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "نام را کامل بنویسید.";
    if (!/^09\d{9}$/.test(toLatinDigits(phone).trim()))
      errs.phone = "شمارهٔ همراه را با ۰۹ و در مجموع ۱۱ رقم بنویسید.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("HK");
    setTrials([{ code: c, name: name.trim(), day, time, plan, note: note.trim() }]);
    setCode(c);
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>
          درخواست جلسهٔ آزمایشی شما ثبت شد. کد پیگیری: <b>{code}</b>
        </p>
        <p className="ok-sub">
          {day}، ساعت {time} را پیشنهاد دادید. تا یک روز کاری برای هماهنگی نهایی تماس می‌گیریم؛
          کفش سالنی و حوله همراه بیاورید.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="نام و نام خانوادگی" error={errors.name} required>
        <input
          className="u-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
        />
      </Field>
      <Field label="شمارهٔ همراه" error={errors.phone} required>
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
      <Field label="روز پیشنهادی">
        <select className="u-select" value={day} onChange={(e) => setDay(e.target.value)}>
          {days.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </Field>
      <Field label="ساعت پیشنهادی">
        <select className="u-select" value={time} onChange={(e) => setTime(e.target.value)}>
          {trialTimes.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field label="پلن موردنظر">
        <select className="u-select" value={plan} onChange={(e) => setPlan(e.target.value)}>
          {planOptions.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </Field>
      <Field label="توضیح کوتاه (سابقهٔ تمرین، آسیب، هدف)">
        <textarea
          className="u-textarea"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        ثبت درخواست جلسهٔ آزمایشی
      </button>
      <p className="form-hint">
        {contactInfo.bring} این فرم نمایشی است؛ درخواست واقعی ارسال نمی‌شود.
      </p>
    </form>
  );
}

