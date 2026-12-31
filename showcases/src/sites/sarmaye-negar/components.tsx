"use client";

/* Site-specific components for «سرمایه‌نگار» (client island).
 * همهٔ ارقام نمایش‌داده‌شده فارسی است؛ اعداد مالی با mono+faNum. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { Menu, X } from "lucide-react";
import { DemoFooter, Field, isEmail, Reveal, cn } from "@/lib/ui";
import { faNum, makeCode, toFaDigits, useDemoList } from "@/lib/demo";
import {
  brand,
  calculator,
  contact,
  cta,
  nav,
  pointsOf,
  reportTopics,
  reports,
  risk,
  type Report,
} from "./content";

/* ---------- helpers ---------- */

const normDigits = (s: string): string =>
  s
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

const digitsOnly = (s: string): string => normDigits(s).replace(/[^\d]/g, "");

const rateOnly = (s: string): string => {
  let t = normDigits(s).replace(/[٬,\s]/g, "").replace(/[^\d.]/g, "");
  const parts = t.split(".");
  if (parts.length > 2) t = `${parts[0]}.${parts.slice(1).join("")}`;
  return t;
};

/** عدد با واحدهای کوتاه فارسی برای محور نمودار. */
function compact(n: number): string {
  if (n >= 1e9) return `${toFaDigits((n / 1e9).toFixed(1).replace(".", "٫"))} میلیارد`;
  if (n >= 1e6) return `${toFaDigits((n / 1e6).toFixed(0))} میلیون`;
  if (n >= 1e3) return `${toFaDigits((n / 1e3).toFixed(0))} هزار`;
  return faNum(Math.round(n));
}

/* ---------- top bar ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const clean = pathname.replace(/\/+$/, "") || "/";
  const isActive = (href: string) => {
    const base = href.replace(/\/+$/, "");
    return clean === base || (base !== "/sarmaye-negar" && clean.startsWith(`${base}/`));
  };

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/sarmaye-negar/" className="brand">
          <span className="brand-mark" aria-hidden="true" />
          {brand.name}
        </Link>
        <nav id="sar-nav" className={cn("nav-links", open && "open")} aria-label="فهرست اصلی">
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
          <Link href={cta.href} className="nav-cta" onClick={() => setOpen(false)}>
            {cta.label}
          </Link>
        </nav>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-controls="sar-nav"
          aria-label="باز و بسته کردن فهرست"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
      </div>
    </header>
  );
}

/* ---------- risk note ---------- */

export function RiskNote({
  title,
  text,
  warn = false,
}: {
  title?: string;
  text?: string;
  warn?: boolean;
}) {
  return (
    <aside className={cn("risk", warn && "warn")}>
      <b>{title ?? risk.title}</b>
      <p>{text ?? risk.text}</p>
    </aside>
  );
}

/* ---------- footer ---------- */

export function SiteFooter() {
  return (
    <footer>
      <div className="u-container foot-grid">
        <div>
          <p className="foot-brand">{brand.name}</p>
          <p className="foot-tagline">{brand.tagline}</p>
          <p className="foot-risk">
            هیچ عددی در این سایت وعدهٔ بازدهی نیست؛ هر بحث بازدهی با یادآوری ریسک همراه است.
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
          <Link href="/sarmaye-negar/team/">تیم</Link>
          <Link href="/sarmaye-negar/contact/">{cta.label}</Link>
        </div>
        <div>
          <p className="foot-title">تماس</p>
          <a href={`tel:${contact.phone.replace(/[^\d]/g, "")}`}>{contact.phone}</a>
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
          <p style={{ color: "rgba(246,244,238,0.66)", fontSize: 13, marginTop: 6 }}>
            {contact.hours}
          </p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- report index با فیلتر موضوع ---------- */

function LedgerRow({ r }: { r: Report }) {
  const body = (
    <>
      <span className="lrow-no">{r.no}</span>
      <span>
        <span className="lrow-title">{r.title}</span>
        <span className="lrow-lead">{r.lead}</span>
      </span>
      <span className="lrow-topic">{r.topic}</span>
      <span className="lrow-meta">
        {r.quarter}
        <br />
        {r.minutes}
      </span>
    </>
  );
  return r.slug ? (
    <Link href={`/sarmaye-negar/didgahha/${r.slug}/`} className="lrow">
      {body}
    </Link>
  ) : (
    <div className="lrow static">{body}</div>
  );
}

export function ReportIndex() {
  const [topic, setTopic] = useState<string>(reportTopics[0]);
  const list =
    topic === reportTopics[0] ? reports : reports.filter((r) => r.topic === topic);

  return (
    <div>
      <div className="chips" role="group" aria-label="فیلتر موضوع گزارش‌ها">
        {reportTopics.map((t) => (
          <button
            key={t}
            type="button"
            className="chip"
            aria-pressed={topic === t}
            onClick={() => setTopic(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {list.length === 0 ? (
          <p style={{ color: "var(--muted)" }}>گزارشی در این موضوع منتشر نشده است.</p>
        ) : (
          <div className="ledger">
            {list.map((r, i) => (
              <Reveal key={r.no} delay={i * 30}>
                <LedgerRow r={r} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- ماشین‌حساب آرام ---------- */

type YearRow = { year: number; deposits: number; balance: number };

export function SlowCalculator() {
  const [principalRaw, setPrincipalRaw] = useState("50000000");
  const [monthlyRaw, setMonthlyRaw] = useState("2000000");
  const [rateRaw, setRateRaw] = useState("25");
  const [years, setYears] = useState(10);

  const principal = Math.min(Number(digitsOnly(principalRaw) || "0"), 1e12);
  const monthly = Math.min(Number(digitsOnly(monthlyRaw) || "0"), 1e11);
  const ratePct = Math.min(Math.max(Number(rateOnly(rateRaw) || "0"), 0), 60);

  const rows: YearRow[] = useMemo(() => {
    const rm = Math.pow(1 + ratePct / 100, 1 / 12) - 1;
    const out: YearRow[] = [];
    let balance = principal;
    let deposits = principal;
    for (let y = 1; y <= years; y++) {
      for (let m = 0; m < 12; m++) balance = (balance + monthly) * (1 + rm);
      deposits += monthly * 12;
      out.push({ year: y, deposits, balance });
    }
    return out;
  }, [principal, monthly, ratePct, years]);

  const last = rows[rows.length - 1];
  const growth = last ? last.balance - last.deposits : 0;
  const series = [principal, ...rows.map((r) => r.balance)];
  const depSeries = [principal, ...rows.map((r) => r.deposits)];
  const maxV = Math.max(...series, 1);

  const W = 660;
  const H = 280;
  const pad = { t: 16, b: 34, s: 54, e: 16 };
  const balPts = pointsOf(series, W, H, pad, { min: 0, max: maxV * 1.04 });
  const depPts = pointsOf(depSeries, W, H, pad, { min: 0, max: maxV * 1.04 });

  const gridVals = [0.25, 0.5, 0.75, 1].map((k) => maxV * 1.04 * k);
  const gy = (v: number) =>
    16 + (1 - v / (maxV * 1.04)) * (H - 16 - 34);
  const midYear = Math.round(years / 2);
  const xAt = (i: number) => pad.s + (i / (series.length - 1)) * (W - pad.s - pad.e);

  return (
    <div>
      <div className="calc-grid">
        <form className="calc-form" onSubmit={(e: FormEvent) => e.preventDefault()}>
          <Field label={calculator.fields.principal.label}>
            <input
              className="u-input"
              dir="ltr"
              inputMode="numeric"
              value={toFaDigits(principalRaw)}
              onChange={(e) => setPrincipalRaw(digitsOnly(e.target.value))}
              aria-describedby="sar-hint-principal"
            />
            <span className="hint" id="sar-hint-principal">
              {calculator.fields.principal.hint}
            </span>
          </Field>
          <Field label={calculator.fields.monthly.label}>
            <input
              className="u-input"
              dir="ltr"
              inputMode="numeric"
              value={toFaDigits(monthlyRaw)}
              onChange={(e) => setMonthlyRaw(digitsOnly(e.target.value))}
              aria-describedby="sar-hint-monthly"
            />
            <span className="hint" id="sar-hint-monthly">
              {calculator.fields.monthly.hint}
            </span>
          </Field>
          <Field label={calculator.fields.rate.label}>
            <input
              className="u-input"
              dir="ltr"
              inputMode="decimal"
              value={toFaDigits(rateRaw)}
              onChange={(e) => setRateRaw(rateOnly(e.target.value))}
              aria-describedby="sar-hint-rate"
            />
            <span className="hint" id="sar-hint-rate">
              {calculator.fields.rate.hint}
            </span>
          </Field>
          <Field label={calculator.fields.years.label}>
            <div className="calc-range">
              <input
                type="range"
                min={1}
                max={25}
                step={1}
                value={years}
                onChange={(e) => setYears(Number(e.target.value))}
                aria-describedby="sar-hint-years"
              />
              <output suppressHydrationWarning>{toFaDigits(years)}</output>
            </div>
            <span className="hint" id="sar-hint-years">
              {calculator.fields.years.hint}
            </span>
          </Field>
          <p className="hint">
            نتایج با هر تغییر، بیدرنگ به‌روز می‌شود. هیچ داده‌ای جایی ارسال نمی‌شود.
          </p>
        </form>

        <div>
          <div className="calc-sums" aria-live="polite">
            <div className="sum">
              <p className="sum-label">{calculator.results.final}</p>
              <p className="sum-value">{faNum(Math.round(last?.balance ?? 0))} تومان</p>
            </div>
            <div className="sum">
              <p className="sum-label">{calculator.results.deposits}</p>
              <p className="sum-value">{faNum(Math.round(last?.deposits ?? 0))} تومان</p>
            </div>
            <div className="sum">
              <p className="sum-label">{calculator.results.growth}</p>
              <p className="sum-value">{faNum(Math.round(growth))} تومان</p>
            </div>
          </div>

          <div className="calc-chart-box">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              role="img"
              aria-label={`نمودار رشد موجودی فرضی در ${toFaDigits(years)} سال`}
            >
              {gridVals.map((v, i) => (
                <g key={i}>
                  <line
                    x1={pad.s}
                    x2={W - pad.e}
                    y1={gy(v)}
                    y2={gy(v)}
                    stroke="var(--line-soft)"
                    strokeWidth="1"
                  />
                  <text
                    x={pad.s - 8}
                    y={gy(v) + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="var(--muted)"
                  >
                    {compact(v)}
                  </text>
                </g>
              ))}
              <line
                x1={pad.s}
                x2={W - pad.e}
                y1={gy(0)}
                y2={gy(0)}
                stroke="var(--line)"
                strokeWidth="1"
              />
              <polygon
                points={`${pad.s},${gy(0)} ${balPts} ${xAt(series.length - 1)},${gy(0)}`}
                fill="rgba(23, 48, 31, 0.06)"
              />
              <polyline
                points={depPts}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2"
                strokeDasharray="6 5"
              />
              <polyline
                points={balPts}
                fill="none"
                stroke="var(--ink)"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              {[0, midYear, series.length - 1].map((i, k) => (
                <text
                  key={k}
                  x={xAt(i)}
                  y={H - 12}
                  textAnchor="middle"
                  fontSize="11"
                  fill="var(--muted)"
                >
                  سال {toFaDigits(i)}
                </text>
              ))}
            </svg>
            <div className="chart-legend">
              <span>
                <i aria-hidden="true" />
                موجودی فرضی
              </span>
              <span>
                <i className="alt" aria-hidden="true" />
                جمع واریزی‌ها
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="calc-lower">
        <div className="calc-table-wrap">
          <table className="tbl">
            <caption className="u-visually-hidden">جدول سال‌به‌سال موجودی فرضی</caption>
            <thead>
              <tr>
                {calculator.tableHead.map((h, i) => (
                  <th key={h} scope="col" className={i > 0 ? "num" : undefined}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.year}>
                  <td>{toFaDigits(r.year)}</td>
                  <td className="num">{faNum(r.deposits)}</td>
                  <td className="num">{faNum(Math.round(r.balance))}</td>
                  <td className="num">{faNum(Math.round(r.balance - r.deposits))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="calc-side">
          <div className="assumptions">
            <h3>{calculator.assumptionTitle}</h3>
            <ul>
              {calculator.assumptions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
          <RiskNote title={calculator.warnTitle} text={calculator.warnText} warn />
        </div>
      </div>
    </div>
  );
}

/* ---------- فرم درخواست جلسه ---------- */

type SessionRow = { id: string; code: string; createdAt: string; topic?: unknown };

export function ConsultForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState(contact.form.topics[0]);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [lastCode, setLastCode] = useState<string | null>(null);
  const sessions = useDemoList("sar.sessions");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "نام را کامل بنویسید.";
    if (!isEmail(email)) errs.email = "ایمیل معتبر نیست.";
    if (message.trim().length < 15)
      errs.message = "چند جملهٔ بیشتر بنویسید تا جلسهٔ اول مفید باشد.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const entry = sessions.add({ code: makeCode("SN"), topic, name: name.trim() });
    setLastCode(entry.code);
  };

  const reset = () => {
    setLastCode(null);
    setName("");
    setEmail("");
    setMessage("");
    setTopic(contact.form.topics[0]);
    setErrors({});
  };

  if (lastCode) {
    return (
      <div className="ok-note" role="status">
        <b>{contact.form.successTitle}</b>
        <p>
          کد پیگیری: <span className="code">{lastCode}</span>
        </p>
        <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 8 }}>
          {contact.form.successNote}
        </p>
        <button type="button" className="btn btn-line" style={{ marginTop: 12 }} onClick={reset}>
          ثبت درخواست دیگر
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label={contact.form.nameField} error={errors.name} required>
        <input
          className="u-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
        />
      </Field>
      <Field label={contact.form.emailField} error={errors.email} required>
        <input
          className="u-input"
          type="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
      </Field>
      <Field label={contact.form.topicField}>
        <select className="u-select" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {contact.form.topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field label={contact.form.messageField} error={errors.message} required>
        <textarea
          className="u-textarea"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-describedby="sar-msg-hint"
        />
        <span className="hint" id="sar-msg-hint">
          {contact.form.messageHint}
        </span>
      </Field>
      <button type="submit" className="btn btn-solid">
        {contact.form.submit}
      </button>
      <p style={{ color: "var(--muted)", fontSize: 12.5 }}>{contact.form.note}</p>
    </form>
  );
}

export function SessionList() {
  const { items, ready, remove } = useDemoList("sar.sessions");

  if (!ready) return null;

  return (
    <div className="sessions">
      <h2>{contact.form.sessionsTitle}</h2>
      {items.length === 0 ? (
        <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 14 }}>
          {contact.form.sessionsEmpty}
        </p>
      ) : (
        <div style={{ marginTop: 12 }}>
          {(items as SessionRow[]).map((s) => (
            <div className="session-row" key={s.id}>
              <span className="session-code">{s.code}</span>
              <span className="session-topic">
                {typeof s.topic === "string" ? s.topic : "موضوع مشخص‌نشده"}
              </span>
              <span className="session-date">
                {new Date(s.createdAt).toLocaleDateString("fa-IR")}
              </span>
              <button
                type="button"
                className="session-remove"
                onClick={() => remove(s.id)}
                aria-label={`حذف درخواست ${s.code}`}
              >
                {contact.form.remove}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- chart legend helper برای صفحات سرور ---------- */

export function ChartLegend({ items }: { items: readonly string[] }) {
  return (
    <div className="chart-legend">
      {items.map((t, i) => (
        <span key={t}>
          <i className={i > 0 ? "alt" : undefined} aria-hidden="true" />
          {t}
        </span>
      ))}
    </div>
  );
}