"use client";

/* Site-specific components for Nazari — Persian (RTL) tree.
 * ترجمهٔ آینه‌ای components.tsx: منطق عیناً یکسان است (لایت‌باکس با ناوبری کیبورد،
 * فرم استعلام چاپ، خبرنامه) و فقط متن‌ها فارسی شده‌اند.
 * نکتهٔ جهت: Lightbox مشترک "@/lib/ui" از پیش RTL-درست است — «بعدی» به ChevronLeft
 * نگاشت می‌شود و برچسب‌های aria فارسی‌اند؛ پس chevron‌ها را اینجا تکرار نمی‌کنیم.
 * دادهٔ دوربین (f/8 · 1/250s · …) داخل span با dir="ltr" لاتین می‌ماند. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { DemoFooter, FaNum, Field, Lightbox, cn, isEmail, type Photo } from "@/lib/ui";
import { makeCode, useDemoList } from "@/lib/demo";
import { toFa } from "@/lib/fa";
import {
  brand,
  contactInfo,
  nav,
  printSizes,
  prints,
  sizeFa,
  specVal,
  type MasonryPhoto,
  type PhotoData,
  type SeriesDetailData,
  type SeriesItem,
} from "./content.fa";

/* ---------- top bar ---------- */

function norm(p: string): string {
  return p.replace(/\/+$/, "") || "/";
}

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (href: string) => {
    const p = norm(pathname ?? "/fa/nazari");
    const h = norm(href);
    return p === h || p.startsWith(`${h}/`);
  };

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/fa/nazari/" className="brand">
          {brand.name}
        </Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-controls="naz-menu"
          aria-label={open ? "بستن فهرست" : "باز کردن فهرست"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
        <nav id="naz-menu" className={cn("nav-links", open && "open")} aria-label="فهرست اصلی">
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
        </nav>
      </div>
    </header>
  );
}

/* ---------- footer ---------- */

export function SiteFooter() {
  return (
    <footer className="foot">
      <div className="u-container foot-grid">
        <div>
          <p className="foot-brand">{brand.name}</p>
          <p className="foot-tag">
            {brand.tagline}. استودیوی {brand.fullName}، {brand.city}.
          </p>
          <div className="foot-demo">
            <DemoFooter siteName={brand.name} />
          </div>
        </div>
        <div className="foot-col">
          <p className="foot-title">صفحه‌ها</p>
          <Link href="/fa/nazari/">خانه</Link>
          {nav.map((n) => (
            <Link key={n.href} href={n.href}>
              {n.label}
            </Link>
          ))}
        </div>
        <div className="foot-col">
          <p className="foot-title">استودیو</p>
          <a href={`mailto:${contactInfo.email}`} dir="ltr">
            {contactInfo.email}
          </a>
          <p>{contactInfo.city}</p>
          <p>{contactInfo.hours}</p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- ردیف‌های یکی‌درمیان سری‌ها (hover: فقط transform روی تصویر) ---------- */

export function SeriesRow({ s, flip = false }: { s: SeriesItem; flip?: boolean }) {
  if (!s.href || !s.cover) return null;
  return (
    <Link href={s.href} className={cn("srow", flip && "srow-flip")}>
      <figure className="sr-media">
        <img src={s.cover.src} alt={s.cover.alt} loading="lazy" width={1152} height={864} />
      </figure>
      <div>
        <p className="sr-year">{toFa(s.year)}</p>
        <h2 className="sr-title">{s.title}</h2>
        <p className="sr-note">{s.note}</p>
        <p className="sr-cta">دیدن سری</p>
      </div>
    </Link>
  );
}

/* ---------- ماسونری آرشیو ---------- */

export function ArchiveMasonry({ photos }: { photos: MasonryPhoto[] }) {
  return (
    <div className="masonry">
      {photos.map((p) => (
        <figure key={p.src} className={cn("m-item", `m-${p.shape}`)}>
          <img src={p.src} alt={p.alt} loading="lazy" width={1152} height={864} />
          <figcaption>
            <span>{p.title}</span>
            <span dir="ltr">{p.cam}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/* ---------- جزئیات سری با لایت‌باکس مشترک ---------- */

export function SeriesDetail({ d }: { d: SeriesDetailData }) {
  const lbPhotos: Photo[] = d.photos.map((p: PhotoData) => ({
    src: p.src,
    alt: p.alt,
    caption: `${p.title} — ${p.cam}`,
  }));

  return (
    <article>
      <header className="u-container detail-head">
        <p className="sr-year">{toFa(d.year)}</p>
        <h1>{d.title}</h1>
        <p className="lead" style={{ marginTop: 16 }}>
          {d.lead}
        </p>
      </header>

      <div className="u-container detail-body">
        <div>
          {d.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <dl className="spec">
          {d.specs.map(([k, v]) => (
            <div key={k} className="spec-row">
              <dt>{k}</dt>
              <dd>{specVal(v)}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section className="u-container detail-gallery" aria-label={`قاب‌های ${d.title}`}>
        <h2>قاب‌ها</h2>
        <p className="gal-hint">
          برای دیدن بزرگ‌تر روی عکس کلیک کنید؛ کلیدهای جهت‌دار بین قاب‌ها جابه‌جا می‌شوند و Escape
          می‌بندد.
        </p>
        <Lightbox photos={lbPhotos} />
      </section>
    </article>
  );
}

/* ---------- فرم استعلام چاپ (جریان نمایشی) ---------- */

export function PrintsForm() {
  const [title, setTitle] = useState("");
  const [size, setSize] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedCode, setSavedCode] = useState<string | null>(null);
  const { add, items } = useDemoList("naz.prints");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!title) errs.title = "یک عکس انتخاب کنید.";
    if (!size) errs.size = "یک اندازه انتخاب کنید.";
    if (!isEmail(email)) errs.email = "ایمیل معتبر نیست.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const entry = add({ code: makeCode("NZ"), title, size, email });
    setSavedCode(entry.code);
  };

  if (savedCode) {
    return (
      <div className="ok-note" role="status">
        <p>
          استعلام ثبت شد. کد مرجع <b>{savedCode}</b>.
        </p>
        <p className="fine">
          این یک سایت نمایشی است؛ چیزی ارسال نشده است. استعلام فقط در همین مرورگر ذخیره می‌شود (
          <FaNum>{items.length}</FaNum> مورد). برای رسیدن به استودیو، به{" "}
          <a href={`mailto:${contactInfo.email}`} dir="ltr">
            {contactInfo.email}
          </a>{" "}
          بنویسید.
        </p>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <Field label="عکس" error={errors.title} required>
        <select className="u-select" value={title} onChange={(e) => setTitle(e.target.value)}>
          <option value="">یک عکس انتخاب کنید</option>
          {prints.map((p) => (
            <option key={p.title} value={p.title}>
              {p.title}
            </option>
          ))}
        </select>
      </Field>
      <Field label="اندازه" error={errors.size} required>
        <select className="u-select" value={size} onChange={(e) => setSize(e.target.value)}>
          <option value="">یک اندازه انتخاب کنید</option>
          {printSizes.map((s) => (
            <option key={s} value={s}>
              {sizeFa(s)}
            </option>
          ))}
        </select>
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
      <button type="submit" className="btn btn-solid">
        ارسال استعلام
      </button>
      <p className="fine">این فرم نمایشی است؛ ایمیلی ارسال نمی‌شود و سفارشی ثبت نمی‌شود.</p>
    </form>
  );
}

/* ---------- خبرنامه (جریان نمایشی، اعتبارسنجی درون‌خطی) ---------- */

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);
  const [done, setDone] = useState(false);
  const { add } = useDemoList("naz.newsletter");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEmail(email)) {
      setError("ایمیل معتبر نیست.");
      return;
    }
    setError(undefined);
    add({ email });
    setDone(true);
  };

  if (done) {
    return (
      <div className="ok-note" role="status">
        <p>ثبت شد. شما در فهرست دریافت یادداشت‌های سری‌ها و ادیشن‌های تازه هستید.</p>
        <p className="fine">
          این یک سایت نمایشی است؛ نشانی فقط در همین مرورگر ذخیره می‌شود و چیزی ارسال نمی‌شود.
        </p>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <Field label="ایمیل" error={error} required>
        <input
          className="u-input"
          type="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        ثبت‌نام
      </button>
      <p className="fine">{contactInfo.newsletterLead}</p>
    </form>
  );
}
