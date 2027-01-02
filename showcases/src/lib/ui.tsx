"use client";

/* Shared UI kit for all showcase sites.
 * Rules for consumers (site agents):
 *  - Never edit this file. Need something new? Build it inside src/sites/<id>/components.tsx.
 *  - All styling comes from CSS custom properties set on the site wrapper (.s-<id>).
 *  - Logical properties only (inline-start/end) so RTL/LTR both work.
 *  - Server components must NOT import functions from this file (client boundary);
 *    use lib/fa.ts for pure helpers.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { toFa } from "./fa";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/* ---------------- Persian digits ---------------- */

export function FaNum({ children }: { children: string | number }) {
  return <span suppressHydrationWarning>{toFa(children)}</span>;
}

/* ---------------- Reveal on scroll ---------------- */

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn("u-reveal", shown && "u-reveal-shown", className)}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
      <style jsx global>{`
        .u-reveal {
          opacity: 0;
          transform: translateY(14px);
          transition: opacity 0.6s ease, transform 0.6s ease;
        }
        .u-reveal-shown {
          opacity: 1;
          transform: none;
        }
        @media (prefers-reduced-motion: reduce) {
          .u-reveal {
            opacity: 1;
            transform: none;
            transition: none;
          }
        }
      `}</style>
    </div>
  );
}

/* ---------------- Tabs (accessible) ---------------- */

export type TabItem = { id: string; label: ReactNode; content: ReactNode };

export function Tabs({
  items,
  label,
  defaultTab,
  tabClass,
  activeClass,
  panelClass,
  listClass,
}: {
  items: TabItem[];
  label: string;
  defaultTab?: string;
  tabClass?: string;
  activeClass?: string;
  panelClass?: string;
  listClass?: string;
}) {
  const [active, setActive] = useState(defaultTab ?? items[0]?.id);
  const baseId = useId();
  const current = items.find((i) => i.id === active) ?? items[0];

  return (
    <div>
      <div role="tablist" aria-label={label} className={listClass}>
        {items.map((it) => {
          const isActive = it.id === current?.id;
          return (
            <button
              key={it.id}
              role="tab"
              id={`${baseId}-tab-${it.id}`}
              aria-selected={isActive}
              aria-controls={`${baseId}-panel-${it.id}`}
              tabIndex={isActive ? 0 : -1}
              className={cn(tabClass, isActive && activeClass)}
              onClick={() => setActive(it.id)}
              onKeyDown={(e) => {
                const idx = items.findIndex((i) => i.id === current?.id);
                if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                  e.preventDefault();
                  const dir = e.key === "ArrowLeft" ? -1 : 1;
                  const next = items[(idx + dir + items.length) % items.length];
                  setActive(next.id);
                  document.getElementById(`${baseId}-tab-${next.id}`)?.focus();
                }
              }}
              type="button"
            >
              {it.label}
            </button>
          );
        })}
      </div>
      {items.map((it) => (
        <div
          key={it.id}
          role="tabpanel"
          id={`${baseId}-panel-${it.id}`}
          aria-labelledby={`${baseId}-tab-${it.id}`}
          hidden={it.id !== current?.id}
          className={panelClass}
        >
          {it.id === current?.id ? it.content : null}
        </div>
      ))}
    </div>
  );
}

/* ---------------- Accordion (accessible) ---------------- */

export type AccordionItem = { id: string; title: ReactNode; content: ReactNode };

export function Accordion({
  items,
  titleClass,
  panelClass,
  itemClass,
  defaultOpen,
}: {
  items: AccordionItem[];
  titleClass?: string;
  panelClass?: string;
  itemClass?: string;
  defaultOpen?: string;
}) {
  const [open, setOpen] = useState<string | null>(defaultOpen ?? null);
  const baseId = useId();

  return (
    <div>
      {items.map((it) => {
        const isOpen = open === it.id;
        return (
          <div key={it.id} className={itemClass}>
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={`${baseId}-acc-${it.id}`}
              onClick={() => setOpen(isOpen ? null : it.id)}
              className={titleClass}
            >
              {it.title}
            </button>
            <div id={`${baseId}-acc-${it.id}`} hidden={!isOpen} className={panelClass}>
              {it.content}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------------- Lightbox ---------------- */

export type Photo = { src: string; alt: string; caption?: string };

export function Lightbox({ photos, children }: { photos: Photo[]; children?: ReactNode }) {
  const [index, setIndex] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIndex(null);
      if (e.key === "ArrowRight") setIndex((i) => (i === null ? null : (i + 1) % photos.length));
      if (e.key === "ArrowLeft") setIndex((i) => (i === null ? null : (i - 1 + photos.length) % photos.length));
    };
    document.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [index, photos.length]);

  const current = index !== null ? photos[index] : null;

  return (
    <div>
      {children ?? (
        <div className="u-lb-grid">
          {photos.map((p, i) => (
            <button key={p.src} type="button" className="u-lb-thumb" onClick={() => setIndex(i)} aria-label={p.alt}>
              <img src={p.src} alt={p.alt} loading="lazy" />
            </button>
          ))}
        </div>
      )}
      {current ? (
        <div
          className="u-lb-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={current.alt}
          onClick={() => setIndex(null)}
        >
          <div className="u-lb-inner" onClick={(e) => e.stopPropagation()}>
            <img src={current.src} alt={current.alt} />
            {current.caption ? <p className="u-lb-caption">{current.caption}</p> : null}
            <div className="u-lb-bar">
              <button type="button" onClick={() => setIndex((i) => (i === null ? null : (i - 1 + photos.length) % photos.length))} aria-label="قبلی">
                <ChevronRight size={18} aria-hidden="true" />
              </button>
              <button ref={closeRef} type="button" onClick={() => setIndex(null)} aria-label="بستن">
                <X size={18} aria-hidden="true" />
              </button>
              <button type="button" onClick={() => setIndex((i) => (i === null ? null : (i + 1) % photos.length))} aria-label="بعدی">
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : null}
      <style jsx global>{`
        .u-lb-grid {
          display: grid;
          gap: 10px;
          grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
        }
        .u-lb-thumb {
          padding: 0;
          overflow: hidden;
          border-radius: 4px;
        }
        .u-lb-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.4s ease;
        }
        .u-lb-thumb:hover img {
          transform: scale(1.04);
        }
        @media (prefers-reduced-motion: reduce) {
          .u-lb-thumb img,
          .u-lb-thumb:hover img {
            transform: none;
            transition: none;
          }
        }
        .u-lb-overlay {
          position: fixed;
          inset: 0;
          z-index: 80;
          background: rgba(8, 8, 8, 0.92);
          display: grid;
          place-items: center;
          padding: 24px;
        }
        .u-lb-inner {
          max-width: min(1100px, 100%);
          max-height: 100%;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .u-lb-inner img {
          max-height: 78vh;
          width: auto;
          max-width: 100%;
          margin-inline: auto;
          object-fit: contain;
        }
        .u-lb-caption {
          color: #eee;
          font-size: 13px;
          text-align: center;
        }
        .u-lb-bar {
          display: flex;
          justify-content: center;
          gap: 10px;
        }
        .u-lb-bar button {
          width: 40px;
          height: 40px;
          border-radius: 999px;
          display: grid;
          place-items: center;
          color: #fff;
          background: rgba(255, 255, 255, 0.12);
          transition: background-color 0.15s ease;
        }
        .u-lb-bar button:hover {
          background: rgba(255, 255, 255, 0.24);
        }
      `}</style>
    </div>
  );
}

/* ---------------- Modal ---------------- */

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    ref.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="u-modal-overlay" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div ref={ref} tabIndex={-1} className="u-modal" onClick={(e) => e.stopPropagation()}>
        <div className="u-modal-head">
          <h3>{title}</h3>
          <button type="button" onClick={onClose} aria-label="بستن">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="u-modal-body">{children}</div>
      </div>
      <style jsx global>{`
        .u-modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 90;
          background: rgba(10, 10, 10, 0.6);
          display: grid;
          place-items: center;
          padding: 20px;
        }
        .u-modal {
          width: min(640px, 100%);
          max-height: 86vh;
          overflow: auto;
          border-radius: 12px;
          padding: 20px;
          background: var(--surface, #fff);
          color: var(--ink, #111);
          border: 1px solid var(--line, #ddd);
        }
        .u-modal-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }
        .u-modal-head button {
          width: 34px;
          height: 34px;
          display: grid;
          place-items: center;
          border-radius: 999px;
        }
      `}</style>
    </div>
  );
}

/* ---------------- Marquee (CSS, pauses on hover) ---------------- */

export function Marquee({ items, className }: { items: string[]; className?: string }) {
  const row = [...items, ...items];
  return (
    <div className={cn("u-marquee", className)} aria-hidden="true">
      <div className="u-marquee-track">
        {row.map((t, i) => (
          <span key={i}>{t}</span>
        ))}
      </div>
      <style jsx global>{`
        .u-marquee {
          overflow: hidden;
          white-space: nowrap;
        }
        .u-marquee-track {
          display: inline-flex;
          gap: 48px;
          padding-inline-end: 48px;
          animation: u-marquee 36s linear infinite;
        }
        .u-marquee:hover .u-marquee-track {
          animation-play-state: paused;
        }
        @keyframes u-marquee {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(-50%);
          }
        }
        [dir="rtl"] .u-marquee-track {
          animation-name: u-marquee-rtl;
        }
        @keyframes u-marquee-rtl {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(50%);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .u-marquee-track {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}

/* ---------------- Form primitives ---------------- */

export function Field({
  label,
  error,
  children,
  required,
}: {
  label: string;
  error?: string;
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <label className="u-field">
      <span className="u-field-label">
        {label}
        {required ? <b aria-hidden="true"> *</b> : null}
      </span>
      {children}
      {error ? (
        <span role="alert" className="u-field-error">
          {error}
        </span>
      ) : null}
      <style jsx global>{`
        .u-field {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .u-field-label {
          font-size: 13px;
          font-weight: 500;
        }
        .u-field-error {
          font-size: 12.5px;
          color: var(--danger, #b3392c);
        }
      `}</style>
    </label>
  );
}

export function isEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
}

/* ---------------- Demo footer (honesty line) ---------------- */

export function DemoFooter({ siteName, lang = "fa" }: { siteName: string; lang?: "fa" | "en" }) {
  return (
    <p className="u-demo-line">
      {lang === "en" ? (
        <>
          {siteName} is a demo website built with{" "}
          <a href="https://burya.ir" target="_blank" rel="noreferrer">
            SiteForge
          </a>
          ; all names, numbers and events are fictional.
        </>
      ) : (
        <>
          {siteName} یک سایت نمایشی است که با{" "}
          <a href="https://burya.ir" target="_blank" rel="noreferrer">
            SiteForge
          </a>{" "}
          ساخته شده؛ همهٔ نام‌ها، اعداد و رویدادها فرضی‌اند.
        </>
      )}
      <style jsx global>{`
        .u-demo-line {
          font-size: 12.5px;
          opacity: 0.75;
        }
        .u-demo-line a {
          text-decoration: underline;
          text-underline-offset: 3px;
        }
      `}</style>
    </p>
  );
}

/* ---------------- localStorage helpers ---------------- */

export function useLocalStorage<T>(key: string, initial: T): [T, (v: T) => void, boolean] {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) setValue(JSON.parse(raw) as T);
    } catch {
      /* ignore */
    }
    setReady(true);
  }, [key]);

  const update = (v: T) => {
    setValue(v);
    try {
      window.localStorage.setItem(key, JSON.stringify(v));
    } catch {
      /* ignore */
    }
  };

  return [value, update, ready];
}
