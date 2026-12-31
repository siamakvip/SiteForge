"use client";

/* کامپوننت‌های تعاملی کلینیک تندرست (client island).
 * ناوبری، تب تخصص‌ها، فیلتر پزشکان، جست‌وجوی پرسش‌ها،
 * نوبت‌دهی سه‌قدمی و فرم تماس. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { Menu, X } from "lucide-react";
import { Accordion, DemoFooter, Field, isEmail, Tabs, cn } from "@/lib/ui";
import { faNum, makeCode, toFaDigits, toman, useDemoList, type DemoEntry } from "@/lib/demo";
import {
  brand,
  contact,
  doctors,
  faq,
  nav,
  slotTimes,
  specialties,
  type Doctor,
  type Specialty,
} from "./content";

/* ---------- ناوبری ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const p = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const isActive = (href: string) =>
    href === "/tandarost/" ? p === "/tandarost/" : p.startsWith(href);

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/tandarost/" className="brand">
          <span className="mark" aria-hidden="true">
            <b>+</b>
          </span>
          تندرست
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
          <Link href="/tandarost/nobat/" className="nav-cta" onClick={() => setOpen(false)}>
            گرفتن نوبت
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
          <p className="foot-tag">{brand.tagline}</p>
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
          <p className="foot-title">پذیرش</p>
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

/* ---------- کارت پزشک (مشترک) ---------- */

export function DoctorCard({ d }: { d: Doctor }) {
  const spec = specialties.find((s) => s.id === d.specId);
  return (
    <article className="doc-card">
      <h3>{d.name}</h3>
      <p className="doc-role">{d.role}</p>
      <p className="doc-days">
        <span>روزهای حضور: </span>
        {d.days.join("، ")}
      </p>
      <div className="doc-foot">
        <span className="doc-fee">
          ویزیت: <b>{toman(d.fee)}</b>
        </span>
        <Link className="doc-link" href="/tandarost/nobat/">
          {spec ? `نوبت ${spec.title}` : "گرفتن نوبت"}
        </Link>
      </div>
    </article>
  );
}

/* ---------- فهرست پزشکان با فیلتر تخصص ---------- */

export function DoctorFilter() {
  const cats: Array<{ id: Specialty["id"] | "all"; label: string }> = [
    { id: "all", label: "همه" },
    ...specialties.map((s) => ({ id: s.id, label: s.title })),
  ];
  const [cat, setCat] = useState<Specialty["id"] | "all">("all");
  const list = cat === "all" ? doctors : doctors.filter((d) => d.specId === cat);

  return (
    <div>
      <div className="chips" role="group" aria-label="فیلتر بر اساس تخصص">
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
        {faNum(list.length)} پزشک و کارشناس
      </p>
      <div className="docs">
        {list.map((d) => (
          <DoctorCard key={d.id} d={d} />
        ))}
      </div>
      {list.length === 0 ? (
        <p className="muted-note">در این تخصص فعلاً پزشکی ثبت نشده است.</p>
      ) : null}
    </div>
  );
}

/* ---------- تب‌های تخصص‌ها ---------- */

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
            هزینهٔ ویزیت این بخش: <b>{toman(s.fee)}</b> — پیش از پرداخت در پذیرش اعلام می‌شود.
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
        <Link className="btn btn-solid" href="/tandarost/nobat/">
          گرفتن نوبت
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
      label="تخصص‌های کلینیک تندرست"
      tabClass="tab"
      activeClass="tab-active"
      listClass="tablist"
      panelClass="tabpanel"
    />
  );
}

/* ---------- پرسش‌های پرتکرار: آکاردئون + جست‌وجو ---------- */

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
          جست‌وجو در پرسش‌ها
        </label>
        <input
          id="faq-q"
          className="u-input"
          type="search"
          placeholder="مثلاً: ناشتا، لغو نوبت، بیمه"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <p className="count-line" aria-live="polite">
        {list.length === faq.length
          ? `${faNum(faq.length)} پرسش`
          : `${faNum(list.length)} پرسش پیدا شد`}
      </p>
      {list.length === 0 ? (
        <p className="muted-note">
          چیزی پیدا نشد. عبارت دیگری بنویسید یا با پذیرش تماس بگیرید.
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

/* ---------- نوبت‌دهی سه‌قدمی + نوبت‌های من ---------- */

type Appt = DemoEntry & {
  spec?: string;
  doctor?: string;
  day?: string;
  slot?: string;
  name?: string;
};

const DAY_NAMES = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];

const isoOf = (d: Date): string => {
  const p2 = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
};

const dayLabel = (d: Date): string => {
  try {
    return new Intl.DateTimeFormat("fa-IR", { day: "numeric", month: "long" }).format(d);
  } catch {
    return toFaDigits(`${d.getDate()}/${d.getMonth() + 1}`);
  }
};

/** روزهای حضور پزشک در دو هفتهٔ آینده (به‌روز، بدون تغییر حین رندر). */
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

/** پر بودن اسلات: قطعی و تکرارپذیر بر اساس پزشک + تاریخ + ساعت. */
function slotFull(doctorId: string, iso: string, slot: string): boolean {
  const s = `${doctorId}|${iso}|${slot}`;
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h) % 5 === 0;
}

const normalizeDigits = (v: string): string =>
  v
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

const phoneOk = (v: string): boolean =>
  /^09\d{9}$/.test(normalizeDigits(v).replace(/[^\d]/g, ""));

const STEP_LABELS = ["تخصص", "پزشک", "روز و ساعت", "تأیید"];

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
    if (name.trim().length < 2) errs.name = "نام را کامل بنویسید.";
    if (!phoneOk(phone)) errs.phone = "شمارهٔ موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد.";
    setErrors(errs);
    if (Object.keys(errs).length > 0 || !spec || !doc || !selDay || !slot) return;
    const entry = add({
      code: makeCode("TD"),
      spec: spec.title,
      doctor: doc.name,
      day: `${selDay.name} ${selDay.label}`,
      slot,
      name: name.trim(),
      phone: normalizeDigits(phone).replace(/[^\d]/g, ""),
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
    <ol className="steps" aria-label="مراحل گرفتن نوبت">
      {STEP_LABELS.map((label, i) => {
        const isCurrent = i === step;
        const isPast = i < step;
        const inner = (
          <>
            <span className="steps-n">{toFaDigits(i + 1)}</span>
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
            <p>نوبت شما ثبت شد.</p>
            <p className="ok-code">کد نوبت: {done.code}</p>
            <p>
              {done.doctor} — {done.spec}
              <br />
              {done.day}، ساعت {done.slot}
            </p>
            <p>
              مبلغ ویزیت در پذیرش و پیش از پرداخت اعلام می‌شود. تا ۲۴ ساعت قبل می‌توانید از بخش
              «نوبت‌های من» لغو کنید.
            </p>
            <div className="ok-actions">
              <a className="btn btn-ghost" href="#my-appts">
                نوبت‌های من
              </a>
              <button type="button" className="btn btn-ghost" onClick={reset}>
                ثبت نوبت دیگر
              </button>
            </div>
          </div>
        ) : (
          <>
            {stepList}

            {step === 0 ? (
              <div aria-label="انتخاب تخصص">
                {specialties.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    className="pick-row"
                    onClick={() => pickSpec(s.id)}
                  >
                    <span className="pick-n">{toFaDigits(i + 1)}</span>
                    <span className="pick-t">{s.title}</span>
                    <span className="pick-p">
                      {s.fee ? toman(s.fee) : "بسته به خدمت"}
                    </span>
                    <span className="pick-d">{s.blurb}</span>
                  </button>
                ))}
              </div>
            ) : null}

            {step === 1 && spec ? (
              <div aria-label={`انتخاب پزشک بخش ${spec.title}`}>
                <button type="button" className="btn-ghost btn" onClick={() => setStep(0)}>
                  بازگشت به تخصص‌ها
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
                        <span className="pk-meta">روزهای حضور: {d.days.join("، ")}</span>
                        <span className="pk-fee">هزینهٔ ویزیت: {toman(d.fee)}</span>
                      </button>
                    ))}
                </div>
              </div>
            ) : null}

            {step === 2 && doc && spec ? (
              <div aria-label="انتخاب روز و ساعت">
                <button type="button" className="btn-ghost btn" onClick={() => setStep(1)}>
                  بازگشت به پزشک‌ها
                </button>
                <p style={{ marginTop: 14 }}>
                  روزهای حضور {doc.name} در دو هفتهٔ آینده:
                </p>
                <div className="day-chips" role="group" aria-label="انتخاب روز">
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
                    <p className="count-line">اسلات‌های روز انتخاب‌شده:</p>
                    <div className="slots" role="group" aria-label="انتخاب ساعت">
                      {slotTimes[spec.id].map((t) => {
                        const full = slotFull(doc.id, iso, t);
                        return (
                          <button
                            key={t}
                            type="button"
                            className="slot"
                            disabled={full}
                            aria-pressed={slot === t}
                            aria-label={full ? `${t} — پر` : t}
                            onClick={() => setSlot(t)}
                          >
                            {t}
                          </button>
                        );
                      })}
                    </div>
                    <p className="slot-legend">
                      اسلات‌های خاکستری پر شده‌اند. تقویم نمایشی است؛ برای نوبت واقعی با پذیرش تماس
                      بگیرید.
                    </p>
                    <div style={{ marginTop: 18 }}>
                      <button
                        type="button"
                        className="btn btn-solid"
                        disabled={!slot}
                        onClick={() => setStep(3)}
                      >
                        ادامه به تأیید
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
            ) : null}

            {step === 3 && spec && doc && selDay && slot ? (
              <form onSubmit={submit} noValidate aria-label="تأیید نوبت">
                <button type="button" className="btn-ghost btn" onClick={() => setStep(2)}>
                  بازگشت به تقویم
                </button>
                <dl style={{ marginTop: 16, fontSize: 14.5 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--line-soft)" }}>
                    <dt style={{ color: "var(--muted)" }}>تخصص</dt>
                    <dd style={{ margin: 0, fontWeight: 500 }}>{spec.title}</dd>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--line-soft)" }}>
                    <dt style={{ color: "var(--muted)" }}>پزشک</dt>
                    <dd style={{ margin: 0, fontWeight: 500 }}>{doc.name}</dd>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--line-soft)" }}>
                    <dt style={{ color: "var(--muted)" }}>روز و ساعت</dt>
                    <dd style={{ margin: 0, fontWeight: 500 }}>
                      {selDay.name} {selDay.label}، ساعت {slot}
                    </dd>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0" }}>
                    <dt style={{ color: "var(--muted)" }}>هزینهٔ ویزیت</dt>
                    <dd style={{ margin: 0, fontWeight: 700 }}>{toman(doc.fee)}</dd>
                  </div>
                </dl>
                <Field label="نام و نام خانوادگی" error={errors.name} required>
                  <input
                    className="u-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                  />
                </Field>
                <Field label="شمارهٔ موبایل" error={errors.phone} required>
                  <input
                    className="u-input"
                    inputMode="tel"
                    dir="ltr"
                    placeholder="۰۹۱۲"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    autoComplete="tel"
                  />
                </Field>
                <button type="submit" className="btn btn-solid">
                  ثبت نوبت
                </button>
                <p className="tiny-note">
                  مبلغ نهایی پیش از پرداخت در پذیرش اعلام می‌شود؛ همان عددی که در این صفحه
                  می‌بینید.
                </p>
              </form>
            ) : null}
          </>
        )}
      </div>

      <aside className="sum-card" aria-label="خلاصهٔ نوبت و راهنما">
        <h3>خلاصهٔ انتخاب شما</h3>
        <dl>
          <div>
            <dt>تخصص</dt>
            <dd>{spec ? spec.title : <span className="sum-empty">—</span>}</dd>
          </div>
          <div>
            <dt>پزشک</dt>
            <dd>{doc ? doc.name : <span className="sum-empty">—</span>}</dd>
          </div>
          <div>
            <dt>روز</dt>
            <dd>{selDay ? `${selDay.name} ${selDay.label}` : <span className="sum-empty">—</span>}</dd>
          </div>
          <div>
            <dt>ساعت</dt>
            <dd>{slot ? slot : <span className="sum-empty">—</span>}</dd>
          </div>
          <div>
            <dt>هزینهٔ ویزیت</dt>
            <dd>
              {doc ? (
                toman(doc.fee)
              ) : spec?.fee ? (
                toman(spec.fee)
              ) : (
                <span className="sum-empty">در پذیرش اعلام می‌شود</span>
              )}
            </dd>
          </div>
        </dl>
        <p className="sum-note">
          پذیرش: شنبه تا چهارشنبه ۸ تا ۲۰، پنجشنبه ۸ تا ۱۳. تلفن: {contact.phone}
        </p>
        <p className="sum-note">
          این جریان نمایشی است؛ نوبت ثبت‌شده در همین مرورگر ذخیره می‌شود و به پذیرش کلینیک متصل
          نیست.
        </p>
      </aside>

      <section className="my-appts" aria-labelledby="my-appts-h" style={{ gridColumn: "1 / -1" }}>
        <h2 id="my-appts-h">نوبت‌های من</h2>
        {!ready ? null : appts.length === 0 ? (
          <p className="muted-note">
            در این مرورگر نوبتی ثبت نشده است. وقتی نوبتی بگیرید، این‌جا همراه با کدش نمایش داده
            می‌شود.
          </p>
        ) : (
          <ul className="appt-list">
            {appts.map((a) => (
              <li key={a.id} className="appt-item">
                <div>
                  <p className="appt-code">کد نوبت: {a.code}</p>
                  <p className="appt-who">
                    {a.doctor} — {a.spec}
                  </p>
                  <p className="appt-meta">
                    {a.day}، ساعت {a.slot}
                  </p>
                </div>
                {cancelId === a.id ? (
                  <span className="appt-confirm">
                    این نوبت لغو شود؟
                    <button
                      type="button"
                      className="yes"
                      onClick={() => {
                        remove(a.id);
                        setCancelId(null);
                      }}
                    >
                      بله، لغو شود
                    </button>
                    <button type="button" className="no" onClick={() => setCancelId(null)}>
                      انصراف
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    className="appt-cancel-btn"
                    onClick={() => setCancelId(a.id)}
                  >
                    لغو نوبت
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {ready && appts.length > 0 ? (
          <p className="tiny-note">
            این فهرست فقط در همین مرورگر ذخیره می‌شود و به پذیرش کلینیک متصل نیست.
          </p>
        ) : null}
      </section>
    </div>
  );
}

/* ---------- فرم تماس ---------- */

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
    if (name.trim().length < 2) errs.name = "نام را کامل بنویسید.";
    if (!phoneOk(phone)) errs.phone = "شمارهٔ موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد.";
    if (email.trim() !== "" && !isEmail(email)) errs.email = "ایمیل معتبر نیست.";
    if (message.trim().length < 15)
      errs.message = "چند جملهٔ بیشتر بنویسید تا بتوانیم دقیق پاسخ دهیم.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const entry = add({
      code: makeCode("TDM"),
      kind,
      name: name.trim(),
      phone: normalizeDigits(phone).replace(/[^\d]/g, ""),
    });
    setCode(entry.code);
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>پیام شما ثبت شد. کد پیگیری: </p>
        <p className="ok-code">{code}</p>
        <p>
          معمولاً تا یک روز کاری پاسخ می‌دهیم. برای موضوع‌های فوری، تماس تلفنی با پذیرش سریع‌تر
          است.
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
      <Field label="شمارهٔ موبایل" error={errors.phone} required>
        <input
          className="u-input"
          inputMode="tel"
          dir="ltr"
          placeholder="۰۹۱۲"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          autoComplete="tel"
        />
      </Field>
      <Field label="ایمیل (اختیاری)" error={errors.email}>
        <input
          className="u-input"
          type="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
      </Field>
      <Field label="موضوع">
        <select className="u-select" value={kind} onChange={(e) => setKind(e.target.value)}>
          {contact.formKinds.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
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
      <p className="tiny-note">این فرم نمایشی است؛ پاسخ واقعی ارسال نمی‌شود.</p>
    </form>
  );
}
