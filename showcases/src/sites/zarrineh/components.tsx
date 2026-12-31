"use client";

/* Site-specific components for جواهرات زرینه (client island). */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Menu, X } from "lucide-react";
import { DemoFooter, Field, Lightbox, cn, type Photo } from "@/lib/ui";
import { makeCode, toFaDigits, toman, useDemoList } from "@/lib/demo";
import {
  brand,
  chipCats,
  contact,
  designForm,
  nav,
  products,
  rowOrder,
  type Cat,
  type Product,
} from "./content";

/* ---------- helpers ---------- */

const FA_TO_EN = "۰۱۲۳۴۵۶۷۸۹";
function toEnDigits(s: string): string {
  return s.replace(/[۰-۹]/g, (d) => String(FA_TO_EN.indexOf(d)));
}
function isMobilePhone(s: string): boolean {
  return /^09\d{9}$/.test(toEnDigits(s.trim()));
}

/* ---------- top bar ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const clean = pathname.replace(/\/+$/, "") || "/";

  const isActive = (href: string) => {
    const h = href.replace(/\/+$/, "");
    if (h === clean) return true;
    // زیرمجموعه‌ها: کالکشن و فروشگاه زیرِ «کالکشن‌ها» می‌شوند
    return h === "/zarrineh/collections" && (clean.startsWith("/zarrineh/collections/") || clean.startsWith("/zarrineh/shop"));
  };

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/zarrineh/" className="brand">
          زرینه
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
          <Link href="/zarrineh/contact/" className="nav-cta" onClick={() => setOpen(false)}>
            استعلام قیمت روز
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
          <p style={{ color: "var(--muted)", fontSize: 14, maxWidth: "42ch" }}>{brand.tagline}</p>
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
          <Link href="/zarrineh/contact/">تماس</Link>
        </div>
        <div>
          <p className="foot-title">تماس</p>
          <a href={`tel:${contact.phone.replace(/[^\d]/g, "")}`}>{contact.phone}</a>
          <a href={`mailto:${contact.email}`} dir="ltr" style={{ textAlign: "start" }}>
            {contact.email}
          </a>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 6 }}>{contact.hours}</p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- کارت قطعه ---------- */

function ProductCard({ p }: { p: Product }) {
  const body: ReactNode = (
    <>
      <span className="pcard-media">
        <img src={p.image} alt={p.alt} loading="lazy" width={900} height={675} />
      </span>
      <span className="pcard-body">
        <span className="pcard-name">{p.name}</span>
        <span className="pcard-spec">
          {p.weight} · {p.karat}
        </span>
        <span className="pcard-price">{toman(p.price)}</span>
        <span className="pcard-cta">{p.href ? "شناسنامهٔ ماتری" : "استعلام تلفنی"}</span>
      </span>
    </>
  );
  return p.href ? (
    <Link href={p.href} className="pcard">
      {body}
    </Link>
  ) : (
    <div className="pcard">{body}</div>
  );
}

/* ---------- ردیف افقی کالکشن (اسکرول دستی) ---------- */

export function CollectionRow({ cat, items }: { cat: string; items: Product[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const nudge = (dir: number) => ref.current?.scrollBy({ left: dir * 300, behavior: "smooth" });

  return (
    <div className="crow-wrap">
      <div className="crow-head">
        <h2>{cat}</h2>
        <span className="crow-n">{toFaDigits(items.length)} قطعه</span>
        <div className="crow-btns">
          <button type="button" onClick={() => nudge(300)} aria-label="قطعه‌های قبلی">
            <ChevronRight size={16} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => nudge(-300)} aria-label="قطعه‌های بعدی">
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="crow" ref={ref}>
        {items.map((p) => (
          <ProductCard key={p.serial} p={p} />
        ))}
      </div>
    </div>
  );
}

export function HomeCollectionPreview() {
  const rings = products.filter((p) => p.cat === "انگشتر");
  const necklaces = products.filter((p) => p.cat === "گردن‌آویز");
  return (
    <div>
      <CollectionRow cat="انگشتر" items={rings} />
      <CollectionRow cat="گردن‌آویز" items={necklaces} />
      <div style={{ textAlign: "center", marginTop: 8 }}>
        <Link href="/zarrineh/collections/" className="btn btn-line">
          همهٔ کالکشن‌ها
        </Link>
      </div>
    </div>
  );
}

/* ---------- فیلتر کالکشن با شمارنده ---------- */

export function CollectionIndex() {
  const [cat, setCat] = useState<"همه" | Cat>("همه");
  const byCat = new Map<string, Product[]>();
  for (const c of rowOrder) byCat.set(c, products.filter((p) => p.cat === c));

  const countOf = (c: "همه" | Cat) => (c === "همه" ? products.length : (byCat.get(c)?.length ?? 0));
  const count = countOf(cat);
  const visibleRows = cat === "همه" ? rowOrder : [cat];

  return (
    <div>
      <div className="chips" role="group" aria-label="فیلتر دستهٔ قطعه‌ها">
        {chipCats.map((c) => (
          <button
            key={c}
            type="button"
            className="chip"
            aria-pressed={cat === c}
            onClick={() => setCat(c)}
          >
            {c}
            <span className="chip-n">{toFaDigits(countOf(c))}</span>
          </button>
        ))}
      </div>

      <p className="zar-count" aria-live="polite">
        {toFaDigits(count)} قطعه در «{cat}»
      </p>

      {count === 0 ? (
        <div className="zar-empty">
          <p>در دستهٔ «{cat}» فعلاً قطعهٔ آماده نداریم.</p>
          <p className="muted">
            دستبند فقط با نقشهٔ شما و در آتلیه ساخته می‌شود؛ سفارش طراحی را ثبت کنید تا از مرحلهٔ
            اسکیس شروع شود.
          </p>
          <Link href="/zarrineh/atelier/" className="btn btn-line">
            سفارش طراحی در آتلیه
          </Link>
        </div>
      ) : (
        visibleRows.map((c) => <CollectionRow key={c} cat={c} items={byCat.get(c) ?? []} />)
      )}
    </div>
  );
}

/* ---------- گالری محصول (Lightbox مشترک) ---------- */

export function ProductGallery({ photos }: { photos: Photo[] }) {
  return (
    <div className="zar-gallery">
      <Lightbox photos={photos} />
      <p className="form-note" style={{ marginTop: 10 }}>
        برای بزرگ‌نمایی روی هر تصویر بزنید؛ در نمای بزرگ با کلیدهای جهت‌دار هم جابه‌جا می‌شود.
      </p>
    </div>
  );
}

/* ---------- فرم استعلام قطعه (وزن / عیار / تلفن) ---------- */

export function ProductInquiry({ productName }: { productName: string }) {
  const [weight, setWeight] = useState("");
  const [karat, setKarat] = useState("۱۸ عیار");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const w = parseFloat(toEnDigits(weight.trim()).replace(/٫/g, "."));
    if (!weight.trim()) errs.weight = "وزن تقریبی را بنویسید.";
    else if (Number.isNaN(w) || w < 0.5 || w > 500) errs.weight = "وزن باید بین ۰٫۵ تا ۵۰۰ گرم باشد.";
    if (!isMobilePhone(phone)) errs.phone = "شمارهٔ همراه با ۰۹ شروع می‌شود و ۱۱ رقم است.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setCode(makeCode("ZR"));
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>
          درخواست استعلام برای {productName} ثبت شد؛ کارشناس زرینه تا پایان امروز تماس می‌گیرد.
        </p>
        <p className="ok-sub">
          کد پیگیری: <b dir="ltr">{code}</b>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="وزن تقریبی موردنظر (گرم)" error={errors.weight} required>
        <input
          className="u-input"
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
          inputMode="decimal"
          placeholder="مثلاً ۴٫۸"
        />
      </Field>
      <Field label="عیار">
        <select className="u-select" value={karat} onChange={(e) => setKarat(e.target.value)}>
          <option>۱۸ عیار</option>
          <option>۲۱ عیار</option>
        </select>
      </Field>
      <Field label="تلفن همراه" error={errors.phone} required>
        <input
          className="u-input"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          inputMode="tel"
          placeholder="۰۹۱۲…"
          dir="ltr"
          style={{ textAlign: "end" }}
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        ثبت استعلام
      </button>
      <p className="form-note">
        کارشناس ما با همین شماره تماس می‌گیرد و قیمت روز را با وزن و عیار شما حساب می‌کند. این فرم
        نمایشی است و تماس واقعی انجام نمی‌شود.
      </p>
    </form>
  );
}

/* ---------- فرم سفارش طراحی + درخواست‌های من ---------- */

type DesignRequest = { id: string; code: string; createdAt: string; brief: string; budget: string; due: string };

export function DesignOrderForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [brief, setBrief] = useState("");
  const [budget, setBudget] = useState(designForm.budgets[1]);
  const [due, setDue] = useState(designForm.dues[0]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);
  const { items, add, remove, ready } = useDemoList("zar.designs");

  const requests: DesignRequest[] = items.map((it) => ({
    id: it.id,
    code: it.code,
    createdAt: it.createdAt,
    brief: String(it.brief ?? ""),
    budget: String(it.budget ?? ""),
    due: String(it.due ?? ""),
  }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "نام را کامل بنویسید.";
    if (!isMobilePhone(phone)) errs.phone = "شمارهٔ همراه با ۰۹ شروع می‌شود و ۱۱ رقم است.";
    if (brief.trim().length < 20) errs.brief = "چند جمله دربارهٔ طرح بنویسید؛ حتی یک توصیف ساده کافی است.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const entry = add({ brief: brief.trim(), budget, due, name: name.trim() });
    setCode(entry.code);
  };

  return (
    <div>
      {code ? (
        <div className="ok-note" role="status">
          <p>درخواست طراحی ثبت شد؛ پس از بررسی، برای جلسهٔ اسکیس وقت‌دهی می‌کنیم.</p>
          <p className="ok-sub">
            کد پیگیری: <b dir="ltr">{code}</b>
          </p>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <Field label="نام" error={errors.name} required>
            <input className="u-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </Field>
          <Field label="تلفن همراه" error={errors.phone} required>
            <input
              className="u-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              inputMode="tel"
              placeholder="۰۹۱۲…"
              dir="ltr"
              style={{ textAlign: "end" }}
            />
          </Field>
          <Field label="توضیح نقشه" error={errors.brief} required>
            <textarea
              className="u-textarea"
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="طرحی که در ذهن دارید؛ حتی اگر فقط یک جمله باشد."
            />
          </Field>
          <Field label="بودجهٔ تقریبی">
            <select className="u-select" value={budget} onChange={(e) => setBudget(e.target.value)}>
              {designForm.budgets.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </Field>
          <Field label="زمان تحویل موردنظر">
            <select className="u-select" value={due} onChange={(e) => setDue(e.target.value)}>
              {designForm.dues.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </Field>
          <button type="submit" className="btn btn-solid">
            ثبت سفارش طراحی
          </button>
          <p className="form-note">{designForm.note}</p>
        </form>
      )}

      <div className="my-list" aria-live="polite">
        <h3 style={{ marginBottom: 6 }}>درخواست‌های من</h3>
        <p className="form-note" style={{ marginBottom: 4 }}>
          فقط روی همین مرورگر ذخیره می‌شود.
        </p>
        {!ready ? null : requests.length === 0 ? (
          <p className="my-empty">هنوز درخواستی ثبت نکرده‌اید.</p>
        ) : (
          requests.map((r) => (
            <div key={r.id} className="my-item">
              <span className="my-code" dir="ltr">
                {r.code}
              </span>
              <span>
                {r.brief.length > 64 ? `${r.brief.slice(0, 64)}…` : r.brief}
                <br />
                <span className="my-date">
                  {new Date(r.createdAt).toLocaleDateString("fa-IR")} · {r.budget} · تحویل {r.due}
                </span>
              </span>
              <button
                type="button"
                className="my-del"
                onClick={() => remove(r.id)}
                aria-label={`حذف درخواست ${r.code}`}
              >
                حذف
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ---------- فرم استعلام قیمت روز (تماس) ---------- */

export function ContactInquiry() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [cat, setCat] = useState(contact.inquiryCats[0]);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "نام را کامل بنویسید.";
    if (!isMobilePhone(phone)) errs.phone = "شمارهٔ همراه با ۰۹ شروع می‌شود و ۱۱ رقم است.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setCode(makeCode("ZR"));
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>درخواست شما ثبت شد؛ کارشناس زرینه در ساعات کاری تماس می‌گیرد.</p>
        <p className="ok-sub">
          کد پیگیری: <b dir="ltr">{code}</b>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="نام" error={errors.name} required>
        <input className="u-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </Field>
      <Field label="تلفن همراه" error={errors.phone} required>
        <input
          className="u-input"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          inputMode="tel"
          placeholder="۰۹۱۲…"
          dir="ltr"
          style={{ textAlign: "end" }}
        />
      </Field>
      <Field label="دستهٔ موردنظر">
        <select className="u-select" value={cat} onChange={(e) => setCat(e.target.value)}>
          {contact.inquiryCats.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Field>
      <Field label="توضیح کوتاه (اختیاری)">
        <textarea
          className="u-textarea"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="اگر وزن و عیار قطعه را می‌دانید، بنویسید."
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        ارسال درخواست
      </button>
      <p className="form-note">
        این فرم نمایشی است؛ پاسخ واقعی ارسال نمی‌شود. برای پیگیری سریع‌تر، تلفن کارگاه در ساعات کاری
        پاسخ‌گو است.
      </p>
    </form>
  );
}
