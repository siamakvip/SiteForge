"use client";

/* کامپوننت‌های کلاینت نسخهٔ فارسی Lissan AI.
 * استایل از theme.css زیر .s-lissan می‌آید؛ فونت‌ها با theme.alt.css روی وزیرمتن می‌رود.
 * منطق با نسخهٔ انگلیسی یکسان است: پاسخ‌های آماده با کلیدواژه‌های فارسی و انگلیسی،
 * و کلیدهای localStorage بدون تغییر. خروجی کد/ردیابی dir="ltr" می‌ماند. */

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Menu, X, Copy, Check } from "lucide-react";
import { DemoFooter, Field, isEmail, useLocalStorage, cn } from "@/lib/ui";
import { makeCode } from "@/lib/demo";
import { toFa } from "@/lib/fa";
import {
  brand,
  chat,
  contact,
  nav,
  pricing,
  tomanFa,
  type Cite,
  type ChatPair,
} from "./content.fa";

/* ---------- نوار بالا ---------- */

export function SiteNav({ active }: { active?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/fa/lissan-ai/" className="brand">
          Lissan<b>AI</b>
          <span className="brand-tag">{brand.version}</span>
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
              aria-current={active === n.key ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {n.label}
            </Link>
          ))}
          <Link
            href="/fa/lissan-ai/contact/"
            className="nav-cta"
            aria-current={active === "contact" ? "page" : undefined}
            onClick={() => setOpen(false)}
          >
            تماس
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
          <p className="foot-brand">
            Lissan<b>AI</b>
          </p>
          <p className="foot-tagline">{brand.tagline}</p>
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
          <Link href="/fa/lissan-ai/contact/">تماس</Link>
        </div>
        <div>
          <p className="foot-title">تماس</p>
          <a dir="ltr" href={`mailto:${brand.email}`}>
            {brand.email}
          </a>
          <p className="foot-version">
            {brand.version} — مستندات در بهمن ۱۴۰۳ به‌روز شده است. همهٔ نام‌ها، اعداد و ارقام این
            سایت فرضی‌اند.
          </p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- میدان اشاره‌گر هیرو (میدان خط SVG، فقط transform/opacity) ---------- */

const FIELD_W = 1440;
const FIELD_H = 520;
const COLS = 16;
const ROWS = 5;

export function PointerField() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const segRefs = useRef<Array<SVGGElement | null>>([]);
  const centersRef = useRef<Array<{ x: number; y: number }>>([]);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = window.matchMedia("(hover: none), (pointer: coarse)");
    /* روی دستگاه لمسی و reduced-motion خاموش: فقط خط‌های ثابت می‌مانند. */
    if (reduce.matches || coarse.matches) return;

    const measure = () => {
      centersRef.current = segRefs.current.map((el) => {
        if (!el) return { x: 0, y: 0 };
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
    };
    measure();
    window.addEventListener("resize", measure);

    const stopLoop = () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
    const tick = () => {
      rafRef.current = null;
      const p = pointerRef.current;
      segRefs.current.forEach((el, i) => {
        if (!el || !p) return;
        const c = centersRef.current[i];
        if (!c) return;
        const dx = p.x - c.x;
        const dy = p.y - c.y;
        const dist = Math.hypot(dx, dy);
        const influence = Math.exp(-dist / 340);
        const angle = Math.atan2(dy, dx) * (180 / Math.PI);
        el.style.transform = `rotate(${(angle * influence).toFixed(2)}deg)`;
      });
    };
    const onMove = (e: PointerEvent) => {
      pointerRef.current = { x: e.clientX, y: e.clientY };
      if (rafRef.current === null) rafRef.current = window.requestAnimationFrame(tick);
    };
    const onLeave = () => {
      pointerRef.current = null;
      segRefs.current.forEach((el) => {
        if (el) el.style.transform = "rotate(0deg)";
      });
    };

    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerleave", onLeave);
    return () => {
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", measure);
      stopLoop();
    };
  }, []);

  const segs: Array<{ x: number; y: number; o: number; accent: boolean }> = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = ((c + 0.5) / COLS) * FIELD_W;
      const y = ((r + 0.5) / ROWS) * FIELD_H;
      const j = (r * 7 + c * 5) % 9;
      const accent = (r * COLS + c) % 23 === 11;
      segs.push({ x, y, o: accent ? 0.5 : 0.05 + (j / 9) * 0.13, accent });
    }
  }

  return (
    <div ref={wrapRef} className="hero-field" aria-hidden="true">
      <svg
        className="field-svg"
        viewBox={`0 0 ${FIELD_W} ${FIELD_H}`}
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
        aria-hidden="true"
      >
        {segs.map((s, k) => (
          <g key={k} transform={`translate(${s.x} ${s.y})`}>
            <g
              ref={(el) => {
                segRefs.current[k] = el;
              }}
              className="field-seg"
            >
              <line
                x1={-13}
                y1={0}
                x2={13}
                y2={0}
                stroke={s.accent ? "var(--accent)" : "var(--muted)"}
                strokeOpacity={s.o}
                strokeWidth={1}
              />
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}

/* ---------- کنسول گفت‌وگو (دموی استریم پاسخ‌های آماده) ---------- */

type Msg = { id: string; role: "user" | "assistant"; text: string; cites: Cite[] };

function matchPair(q: string): ChatPair {
  const s = q.toLowerCase();
  let best: { pair: ChatPair; score: number } | null = null;
  for (const p of chat.pairs) {
    const score = p.keys.reduce((acc, k) => (s.includes(k) ? acc + 1 : acc), 0);
    if (score > 0 && (!best || score > best.score)) best = { pair: p, score };
  }
  return best ? best.pair : chat.fallback;
}

export function ChatConsole({ variant = "full" }: { variant?: "compact" | "full" }) {
  const idRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const reduceRef = useRef(false);

  const [messages, setMessages] = useState<Msg[]>([
    { id: "m0", role: "assistant", text: chat.greeting, cites: [] },
  ]);
  const [draft, setDraft] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [activeCites, setActiveCites] = useState<Record<string, string[]>>({});

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduceRef.current = mq.matches;
    const upd = () => {
      reduceRef.current = mq.matches;
    };
    mq.addEventListener?.("change", upd);
    return () => mq.removeEventListener?.("change", upd);
  }, []);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, draft]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const ask = (raw: string) => {
    const q = raw.trim();
    if (!q || busy) return;
    const pair = matchPair(q);
    idRef.current += 1;
    const userId = `m${idRef.current}`;
    idRef.current += 1;
    const answerId = `m${idRef.current}`;
    setMessages((prev) => [...prev, { id: userId, role: "user", text: q, cites: [] }]);
    setInput("");
    setBusy(true);

    const finish = () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setDraft(null);
      setBusy(false);
      setMessages((prev) => [
        ...prev,
        { id: answerId, role: "assistant", text: pair.text, cites: pair.cites },
      ]);
    };

    if (reduceRef.current) {
      /* reduced-motion: پاسخ کامل، بلافاصله. */
      finish();
      return;
    }
    const words = pair.text.split(" ");
    let i = 0;
    setDraft("");
    timerRef.current = window.setInterval(() => {
      i += 1;
      if (i >= words.length) {
        finish();
      } else {
        setDraft(words.slice(0, i).join(" ") + " ");
      }
    }, 42);
  };

  const reset = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    idRef.current = 0;
    setMessages([{ id: "m0", role: "assistant", text: chat.greeting, cites: [] }]);
    setDraft(null);
    setBusy(false);
    setActiveCites({});
    setInput("");
  };

  const toggleCite = (msgKey: string, citeId: string) => {
    setActiveCites((prev) => {
      const cur = prev[msgKey] ?? [];
      const next = cur.includes(citeId) ? cur.filter((x) => x !== citeId) : [...cur, citeId];
      return { ...prev, [msgKey]: next };
    });
  };

  const renderMarked = (m: Msg, text: string, withCaret: boolean) => {
    const activeIds = activeCites[m.id] ?? [];
    const parts = text.split(/(\[\d\])/g);
    return (
      <>
        {parts.map((part, i) => {
          const hit = /^\[(\d)\]$/.exec(part);
          if (hit) {
            const on = activeIds.includes(hit[1]);
            return (
              <button
                key={i}
                type="button"
                className="cite-mark"
                aria-pressed={on}
                aria-label={`هایلایت استناد ${toFa(hit[1])}`}
                onClick={() => toggleCite(m.id, hit[1])}
              >
                [{hit[1]}]
              </button>
            );
          }
          return <span key={i}>{part}</span>;
        })}
        {withCaret ? <span className="caret" aria-hidden="true" /> : null}
      </>
    );
  };

  return (
    <div className={cn("panel", "chat-console", variant === "compact" && "compact")}>
      <div className="panel-head">
        <span className="panel-dots">
          <i className="dot-accent" aria-hidden="true" />
          <i aria-hidden="true" />
          <i aria-hidden="true" />
          <span>{chat.panelTitle}</span>
        </span>
        <span className="panel-tag">دمو</span>
      </div>

      <div className="chat-log" ref={logRef} aria-live="polite" aria-label="رونوشت گفت‌وگو">
        {messages.map((m) => {
          const active = activeCites[m.id] ?? [];
          return (
            <div key={m.id} className={cn("msg", m.role)}>
              <span className="who">{m.role === "user" ? "شما" : "Lissan"}</span>
              <p className="mtext">{renderMarked(m, m.text, false)}</p>
              {m.cites.length > 0 ? (
                <div className="cite-row" role="group" aria-label="استنادهای این پاسخ">
                  {m.cites.map((c) => {
                    const on = active.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        className="cite-chip"
                        aria-pressed={on}
                        onClick={() => toggleCite(m.id, c.id)}
                      >
                        <span className="cite-id">[{c.id}]</span> {c.label}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
        {draft !== null ? (
          <div className="msg assistant" aria-busy="true">
            <span className="who">Lissan</span>
            <p className="mtext">
              {renderMarked(
                { id: "draft", role: "assistant", text: "", cites: [] },
                draft,
                true,
              )}
            </p>
          </div>
        ) : null}
      </div>

      <div className="chat-foot">
        <div className="sugg-row" role="group" aria-label="پرسش‌های پیشنهادی">
          {chat.suggestions.map((s) => (
            <button key={s} type="button" className="sugg" onClick={() => ask(s)}>
              {s}
            </button>
          ))}
        </div>
        <form
          className="chat-inputrow"
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
        >
          <label className="u-visually-hidden" htmlFor="lissan-chat-input-fa">
            {chat.inputLabel}
          </label>
          <input
            id="lissan-chat-input-fa"
            className="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={chat.placeholder}
            autoComplete="off"
          />
          <button type="submit" className="btn btn-solid" disabled={busy}>
            {chat.sendLabel}
          </button>
        </form>
        <div className="chat-status">
          <span>{chat.demoLabel}</span>
          <span>
            {busy ? (
              <span className="status-live">وضعیت: در حال استریم</span>
            ) : (
              "وضعیت: آماده"
            )}
          </span>
          <button type="button" className="sugg" onClick={reset}>
            {chat.resetLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- بلوک کد با کپی (کد همیشه dir="ltr") ---------- */

export function CodeBlock({ title, lang, code }: { title: string; lang: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  const onCopy = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(code);
      ok = true;
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = code;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (!ok) return;
    setCopied(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="codeblock">
      <div className="codebar">
        <span>
          {title} · {lang}
        </span>
        <button
          type="button"
          className={cn("copy-btn", copied && "copied")}
          onClick={onCopy}
        >
          {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
          <span aria-live="polite">{copied ? "کپی شد" : "کپی"}</span>
        </button>
      </div>
      <pre dir="ltr">
        <code>{code}</code>
      </pre>
    </div>
  );
}

/* ---------- جدول قیمت با کلید سالانه/ماهانه ---------- */

export function PricingTable() {
  const [annual, setAnnual] = useState(true);

  const priceNote = (key: string, billingNote: string) => {
    if (key === "team")
      return annual ? "هر صندلی / ماه، صورتحساب سالانه" : "هر صندلی / ماه، صورتحساب ماهانه";
    return billingNote;
  };

  const priceText = (v: number | "custom") =>
    typeof v === "number" ? tomanFa(v) : pricing.customLabel;

  return (
    <div>
      <div
        style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", marginBottom: 22 }}
      >
        <div className="toggle" role="group" aria-label={pricing.toggleLabel}>
          <button type="button" aria-pressed={annual} onClick={() => setAnnual(true)}>
            {pricing.annualLabel}
          </button>
          <button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)}>
            {pricing.monthlyLabel}
          </button>
        </div>
        <p className="mono" aria-live="polite">
          {annual
            ? pricing.annualNote
            : "ماهانه در ابتدای هر دوره محاسبه می‌شود؛ هر زمان می‌توانید به سالانه سوئیچ کنید."}
        </p>
      </div>

      <div className="table-scroll">
        <table className="price-table">
          <thead>
            <tr>
              <th scope="col">
                <span className="u-visually-hidden">ویژگی</span>
              </th>
              {pricing.tiers.map((t) => (
                <th key={t.key} scope="col" className={cn(t.featured && "featured")}>
                  <span className="t-name">{t.name}</span>
                  <span className="t-blurb">{t.blurb}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row" style={{ background: "var(--surface)" }}>
                قیمت
              </th>
              {pricing.tiers.map((t) => (
                <td key={t.key} className={cn(t.featured && "featured")}>
                  <span className="price-big">{priceText(annual ? t.priceAnnual : t.priceMonthly)}</span>
                  <span className="price-note">{priceNote(t.key, t.billingNote)}</span>
                </td>
              ))}
            </tr>
            {pricing.rows.map((row) => (
              <tr key={row[0]}>
                <th scope="row">{row[0]}</th>
                {row.slice(1).map((cell, i) => (
                  <td key={pricing.tiers[i]?.key ?? i}>{cell}</td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row">شروع</th>
              {pricing.tiers.map((t) => (
                <td key={t.key}>
                  <Link href={t.cta.href} className={cn("btn", t.featured ? "btn-solid" : "btn-line")}>
                    {t.cta.label}
                  </Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- فرم تماس (جریان نمایشی صادق) ---------- */

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [topic, setTopic] = useState(contact.topics[0]);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);
  const [, setRequests] = useLocalStorage<Array<{ code: string }>>("lissan.requests", []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "نامی بنویسید تا بدانیم چطور پاسخ بدهیم.";
    if (!isEmail(email)) errs.email = "این نشانی ایمیل درست به نظر نمی‌رسد.";
    if (message.trim().length < 15)
      errs.message = "کمی بیشتر توضیح دهید — دو جمله کافی است.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("LIS");
    setRequests([{ code: c }]);
    setCode(c);
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>
          محلی ثبت شد. کد ارجاع این نشست: <b>{code}</b>
        </p>
        <p className="sub">{contact.successNote}</p>
        <p className="sub">{contact.responseNote}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="نام" error={errors.name} required>
        <input
          className="u-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
        />
      </Field>
      <Field label="ایمیل کاری" error={errors.email} required>
        <input
          className="u-input"
          type="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
      </Field>
      <Field label="شرکت (اختیاری)">
        <input
          className="u-input"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          autoComplete="organization"
        />
      </Field>
      <Field label="موضوع">
        <select className="u-select" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {contact.topics.map((t) => (
            <option key={t}>{t}</option>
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
      <p className="form-note">{contact.formNote}</p>
    </form>
  );
}
