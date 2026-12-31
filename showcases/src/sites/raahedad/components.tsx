"use client";

/* Site-specific components for مؤسسهٔ حقوقی راهِ داد (client island). */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronDown, ChevronUp, Menu, X } from "lucide-react";
import { Accordion, DemoFooter, Field, isEmail, Reveal, Tabs, cn } from "@/lib/ui";
import { makeCode, toFaDigits, useDemoList, type DemoEntry } from "@/lib/demo";
import {
  brand,
  contact,
  hero,
  hozeha,
  hozhOptions,
  maqalat,
  mainHozeh,
  nav,
  tarifeNote,
  vakilTabs,
  vokala,
  vokalaNote,
  type Hozeh,
  type Vakil,
} from "./content";

/* ---------- سربرگ: رد اطلاعاتی + نوار اصلی ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const p = (pathname ?? "").replace(/\/+$/, "") + "/";
  const isActive = (href: string) => p === href || (href !== "/raahedad/" && p.startsWith(href));

  return (
    <>
      <div className="utility">
        <div className="u-container utility-in">
          <span>{contact.hours}</span>
          <span className="hide-sm">
            <a href={`tel:${contact.phoneTel}`}>{contact.phone}</a>
            <span className="sep" aria-hidden="true">·</span>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
          </span>
        </div>
      </div>
      <header className="topbar">
        <div className="u-container topbar-in">
          <Link href="/raahedad/" className="brand" onClick={() => setOpen(false)}>
            <span className="brand-name">راهِ داد</span>
            <span className="brand-sub">مؤسسهٔ حقوقی املاک و قراردادهای تجاری</span>
          </Link>
          <button
            type="button"
            className="burger"
            aria-expanded={open}
            aria-controls="rd-nav"
            aria-label="باز و بسته کردن فهرست"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
          <nav id="rd-nav" className={cn("nav-links", open && "open")} aria-label="فهرست اصلی">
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
            <Link href="/raahedad/moshavere/" className="nav-cta" onClick={() => setOpen(false)}>
              رزرو جلسهٔ نخست
            </Link>
          </nav>
        </div>
      </header>
    </>
  );
}

/* ---------- پابرگ ---------- */

export function SiteFooter() {
  return (
    <footer>
      <div className="u-container foot-grid">
        <div>
          <p className="foot-brand">{brand.short}</p>
          <p className="foot-law">{brand.law}</p>
          <p className="foot-note">{brand.address}</p>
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
          <Link href="/raahedad/moshavere/">مشاوره</Link>
        </div>
        <div>
          <p className="foot-title">تماس</p>
          <a href={`tel:${contact.phoneTel}`}>{contact.phone}</a>
          <a href={`mailto:${contact.email}`} dir="ltr" style={{ textAlign: "start" }}>
            {contact.email}
          </a>
          <p className="foot-note" style={{ marginTop: 6 }}>
            {contact.hours}
          </p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- خانه: هیرو ---------- */

export function Hero() {
  return (
    <div className="u-container hero">
      <div className="hero-copy">
        <p className="hero-eyebrow">{hero.kicker}</p>
        <h1>
          {hero.title[0]}
          <br />
          {hero.title[1]}
        </h1>
        <p className="lead">{hero.lead}</p>
        <div className="hero-stats">
          {hero.stats.map((s) => (
            <div key={s.label}>
              <b>{s.num}</b>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
        <div className="hero-actions">
          <Link href="/raahedad/moshavere/" className="btn btn-solid">
            رزرو جلسهٔ نخست
          </Link>
          <Link href="/raahedad/hozh-ha/" className="btn btn-line">
            حوزه‌های کاری
          </Link>
        </div>
      </div>
      <figure className="hero-figure">
        <img src={hero.image.src} alt={hero.image.alt} width={1344} height={768} />
        <figcaption className="hero-figcap">
          <span>{hero.caption}</span>
          <span>{hero.credit}</span>
        </figcaption>
      </figure>
    </div>
  );
}

/* ---------- خانه: دو بلوک بزرگ حوزه ---------- */

export function HozehBlocks() {
  return (
    <div>
      {mainHozeh.map((h, i) => (
        <Reveal key={h.id}>
          <article className={cn("hblock", i % 2 === 1 && "flip")}>
            <figure className="hb-media">
              <img src={h.image.src} alt={h.image.alt} width={900} height={675} loading="lazy" />
              <figcaption>{h.image.caption}</figcaption>
            </figure>
            <div>
              <p className="hb-kicker">
                <b>حوزهٔ {h.idx}</b>
                <span>تمرکز اصلی مؤسسه</span>
              </p>
              <h2>{h.name}</h2>
              <p>{h.text}</p>
              <ul className="hb-services">
                {h.services.map((s, j) => (
                  <li key={s}>
                    <span>{toFaDigits(j + 1)}</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
              <div className="hb-more">
                <Link href={h.href} className="text-link">
                  صفحهٔ تفصیلی {h.name}
                </Link>
              </div>
            </div>
          </article>
        </Reveal>
      ))}
    </div>
  );
}

/* ---------- حوزه‌ها: آکاردئون با کیبورد ---------- */

function HozehContent({ h }: { h: Hozeh }) {
  return (
    <div className="acc-grid">
      <div>
        <p>{h.intro}</p>
        <ul className="hb-services">
          {h.services.map((s, j) => (
            <li key={s}>
              <span>{toFaDigits(j + 1)}</span>
              <span>{s}</span>
            </li>
          ))}
        </ul>
        {h.href ? (
          <p style={{ marginTop: 16 }}>
            <Link href={h.href} className="text-link">
              صفحهٔ تفصیلی حوزهٔ {h.short}
            </Link>
          </p>
        ) : null}
      </div>
      <div className="case-box">
        <p className="cb-title">نمونهٔ پروندهٔ بی‌نام</p>
        <p>{h.caseSample}</p>
      </div>
    </div>
  );
}

export function HozehAccordion() {
  const items = hozeha.map((h, i) => ({
    id: h.id,
    title: (
      <>
        <span className="acc-idx">{toFaDigits(String(i + 1).padStart(2, "0"))}</span>
        <span className="acc-main">
          <span className="acc-title">{h.name}</span>
          <span className="acc-hint">
            {toFaDigits(h.services.length)} خدمت اصلی
          </span>
        </span>
        <ChevronDown size={18} className="acc-icon" aria-hidden="true" />
      </>
    ),
    content: <HozehContent h={h} />,
  }));

  return (
    <Accordion
      items={items}
      defaultOpen="amlak"
      titleClass="acc-btn"
      panelClass="acc-panel"
      itemClass="acc-item"
    />
  );
}

/* ---------- وکلا: جدول با مرتب‌سازی سابقه ---------- */

export function VokalaTable() {
  const [dir, setDir] = useState<"asc" | "desc" | null>(null);
  const sorted: Vakil[] = dir
    ? [...vokala].sort((a, b) => (dir === "asc" ? a.exp - b.exp : b.exp - a.exp))
    : vokala;

  const toggle = () => setDir(dir === "desc" ? "asc" : "desc");

  return (
    <div>
      <div className="table-wrap">
        <table>
          <caption className="u-visually-hidden">
            فهرست وکلای مؤسسه؛ ستون سابقه با کیبورد قابل مرتب‌سازی است
          </caption>
          <thead>
            <tr>
              <th scope="col">نام</th>
              <th scope="col">حوزهٔ تخصص</th>
              <th scope="col" aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : undefined}>
                <button type="button" className="th-sort" onClick={toggle}>
                  سابقه (سال)
                  {dir === "asc" ? (
                    <ChevronUp size={14} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={14} aria-hidden="true" />
                  )}
                </button>
              </th>
              <th scope="col">پروانه (نمونه)</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((v) => (
              <tr key={v.name}>
                <td className="cell-name">{v.name}</td>
                <td>{v.field}</td>
                <td className="cell-num">{toFaDigits(v.exp)}</td>
                <td className="cell-num">{v.licence}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="table-note">{vokalaNote}</p>
    </div>
  );
}

/* ---------- وکلا: تب جزئیات دو وکیل ---------- */

export function VokalaTabs() {
  const items = vakilTabs.map((v) => ({
    id: v.id,
    label: v.name,
    content: (
      <div>
        <p className="vk-head">{v.head}</p>
        <dl>
          {v.rows.map(([k, val]) => (
            <div key={k} className="vk-row">
              <dt>{k}</dt>
              <dd>{val}</dd>
            </div>
          ))}
        </dl>
      </div>
    ),
  }));

  return (
    <Tabs
      items={items}
      label="جزئیات دو وکیل"
      listClass="tablist"
      tabClass="tab"
      activeClass="tab-active"
      panelClass="tabpanel"
    />
  );
}

/* ---------- یادداشت‌ها: فیلتر حوزه + شمارندهٔ زنده ---------- */

const maqalatCats = ["همه", "ملکی", "تجاری", "داوری"] as const;

export function MaqalatIndex() {
  const [cat, setCat] = useState<(typeof maqalatCats)[number]>("همه");
  const list = cat === "همه" ? maqalat : maqalat.filter((m) => m.hozeh === cat);

  return (
    <div>
      <div className="chips" role="group" aria-label="فیلتر حوزهٔ یادداشت‌ها">
        {maqalatCats.map((c) => (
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
      <p className="count-line" aria-live="polite">
        {toFaDigits(list.length)} یادداشت در این فهرست
      </p>
      <div>
        {list.length === 0 ? (
          <p style={{ color: "var(--muted)" }}>یادداشتی در این حوزه منتشر نشده است.</p>
        ) : (
          list.map((m) => {
            const inner = (
              <>
                <span className="art-date">{m.date}</span>
                <span className="art-body">
                  <span className="art-title">{m.title}</span>
                  <span className="art-sum">{m.summary}</span>
                  <span className="art-read">زمان مطالعه: {m.read}</span>
                </span>
                <span className="art-tag">{m.hozeh}</span>
              </>
            );
            return m.href ? (
              <Link key={m.id} href={m.href} className="art-row">
                {inner}
              </Link>
            ) : (
              <div key={m.id} className="art-row">
                {inner}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

/* ---------- مشاوره: فرم رزرو + فهرست درخواست‌ها ---------- */

type ConsultEntry = DemoEntry & { hozeh: string; date: string; summary: string };

function contactOk(v: string): boolean {
  const t = v.trim();
  if (!t) return false;
  if (t.includes("@")) return isEmail(t);
  const latin = t.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
  const digits = latin.replace(/[^\d]/g, "");
  return /^0\d{10}$/.test(digits);
}

export function MoshavereForm() {
  const [name, setName] = useState("");
  const [hoieh, setHozeh] = useState("");
  const [date, setDate] = useState("");
  const [contactLine, setContactLine] = useState("");
  const [summary, setSummary] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedCode, setSavedCode] = useState<string | null>(null);
  const list = useDemoList("rd.consults");
  const items = list.items as ConsultEntry[];
  const add = list.add;
  const remove = list.remove;
  const ready = list.ready;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "نام را کامل بنویسید.";
    if (!hoieh) errs.hoieh = "حوزه را از فهرست انتخاب کنید.";
    if (!date) errs.date = "تاریخ ترجیحی را انتخاب کنید.";
    if (!contactOk(contactLine)) errs.contact = "شمارهٔ تلفن یازده‌رقمی یا یک ایمیل معتبر بنویسید.";
    if (summary.trim().length < 20)
      errs.summary = "خلاصهٔ موضوع را در حد چند جمله بنویسید؛ حداقل بیست نویسه.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const entry = add({
      code: makeCode("RD"),
      hozeh: hoieh,
      date,
      summary: summary.trim(),
      contact: contactLine.trim(),
    });
    setSavedCode(entry.code);
  };

  if (savedCode) {
    return (
      <div className="form-panel">
        <div className="ok-note" role="status">
          <p>
            درخواست شما ثبت شد. کد پیگیری: <b>{savedCode}</b>
          </p>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 8 }}>
            تا یک روز کاری برای تأیید وقت تماس می‌گیریم. اگر تاریخ پیشنهادی آزاد نباشد، یک وقت
            جایگزین پیشنهاد می‌شود.
          </p>
        </div>
        <ConsultList
          items={items}
          ready={ready}
          onRemove={(id) => {
            remove(id);
          }}
        />
        <p style={{ color: "var(--muted)", fontSize: 12.5, marginTop: 18 }}>
          این فرم نمایشی است؛ جلسهٔ واقعی رزرو نمی‌شود و داده‌ها فقط در همین مرورگر می‌ماند.
        </p>
      </div>
    );
  }

  return (
    <div className="form-panel">
      <h2>فرم رزرو</h2>
      <p className="fp-sub">پر کردن این فرم حدود یک دقیقه وقت می‌گیرد.</p>
      <form onSubmit={submit} noValidate>
        <Field label="نام" error={errors.name} required>
          <input
            className="u-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
          />
        </Field>
        <Field label="حوزهٔ پرونده" error={errors.hoieh} required>
          <select
            className="u-select"
            value={hoieh}
            onChange={(e) => setHozeh(e.target.value)}
          >
            <option value="">حوزه را انتخاب کنید</option>
            {hozhOptions.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </Field>
        <Field label="تاریخ ترجیحی جلسه" error={errors.date} required>
          <input
            className="u-input"
            type="date"
            dir="ltr"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
        <Field label="تلفن یا ایمیل" error={errors.contact} required>
          <input
            className="u-input"
            dir="ltr"
            value={contactLine}
            onChange={(e) => setContactLine(e.target.value)}
            autoComplete="email"
          />
        </Field>
        <Field label="خلاصهٔ موضوع" error={errors.summary} required>
          <textarea
            className="u-textarea"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="در دو سه جمله بنویسید موضوع چیست و در چه مرحله‌ای است؛ اسناد را می‌توانید در جلسهٔ نخست بیاورید."
          />
        </Field>
        <button type="submit" className="btn btn-solid">
          ثبت درخواست جلسهٔ نخست
        </button>
        <p style={{ color: "var(--muted)", fontSize: 12.5 }}>
          این فرم نمایشی است؛ جلسهٔ واقعی رزرو نمی‌شود و داده‌ها فقط در همین مرورگر می‌ماند.
        </p>
      </form>
      <ConsultList
        items={items}
        ready={ready}
        onRemove={(id) => {
          remove(id);
        }}
      />
    </div>
  );
}

function ConsultList({
  items,
  ready,
  onRemove,
}: {
  items: ConsultEntry[];
  ready: boolean;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="consult-list">
      <p className="foot-title" style={{ color: "var(--ink)" }}>
        درخواست‌های ثبت‌شدهٔ شما در این مرورگر
      </p>
      {ready && items.length === 0 ? (
        <p style={{ color: "var(--muted)", fontSize: 14 }}>
          هنوز درخواستی ثبت نکرده‌اید؛ پس از ثبت، فهرست این‌جا می‌ماند تا پیگیری کنید.
        </p>
      ) : null}
      {items.map((it) => (
        <div key={it.id} className="consult-row">
          <span className="consult-code">{it.code}</span>
          <span className="consult-info">
            <b>{it.hozeh}</b> — {toFaDigits(it.date)}
            <br />
            {it.summary.length > 60 ? `${it.summary.slice(0, 60)}…` : it.summary}
          </span>
          <button type="button" className="consult-del" onClick={() => onRemove(it.id)}>
            حذف
          </button>
        </div>
      ))}
    </div>
  );
}

/* ---------- تعرفه: یادداشت ---------- */

export function TarifeNote() {
  return <p className="table-note">{tarifeNote}</p>;
}
