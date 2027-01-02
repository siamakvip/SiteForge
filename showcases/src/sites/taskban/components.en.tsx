"use client";

/* Site-specific components for Taskban (client island), English edition.
 * Every product mock is built from CSS divs — no images. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Menu,
  X,
  Check,
  Minus,
  Plus,
  Wallet,
  ShieldCheck,
  BarChart3,
  ListChecks,
  SquareKanban,
  CalendarDays,
  MessageSquare,
  Paperclip,
  Filter,
  Flag,
  ChevronRight,
  BellRing,
  Lock,
  Timer,
  Users,
  LayoutList,
} from "lucide-react";
import {
  Accordion,
  DemoFooter,
  Field,
  Reveal,
  Tabs,
  cn,
  isEmail,
  useLocalStorage,
  type AccordionItem,
} from "@/lib/ui";
import { makeCode } from "@/lib/demo";
import {
  billingCopy,
  brand,
  ctaBand,
  capabilities,
  compare,
  contactCopy,
  docs,
  featureTabs,
  hero,
  mockKanban,
  mockList,
  mockReport,
  nav,
  plans,
  pricingFaqs,
  quickSteps,
  signupCopy,
  tomanEn,
  type Plan,
} from "./content.en";

/* ---------- icon maps driven by content ---------- */

const capIcons: Record<string, typeof ListChecks> = {
  list: LayoutList,
  kanban: SquareKanban,
  chart: BarChart3,
};

const docIcons: Record<string, typeof ListChecks> = {
  list: ListChecks,
  filter: Filter,
  chart: BarChart3,
  shield: ShieldCheck,
};

const featIcons: Record<string, Array<typeof ListChecks>> = {
  board: [SquareKanban, CalendarDays, ListChecks, Flag],
  team: [MessageSquare, Paperclip, BellRing, Users],
  control: [BarChart3, ShieldCheck, Lock, Timer],
};

/* ---------- top bar ---------- */

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (href: string) => {
    const p = pathname.replace(/\/+$/, "") || "/";
    const h = href.replace(/\/+$/, "") || "/";
    return p === h;
  };

  return (
    <header className="topbar">
      <div className="u-container topbar-in">
        <Link href="/en/taskban/" className="brand" aria-label={brand.name}>
          <span className="brand-mark" aria-hidden="true">
            <Check size={15} strokeWidth={3} />
          </span>
          {brand.name}
        </Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
        <nav className={cn("nav-links", open && "open")} aria-label="Main navigation">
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
          <Link href="/en/taskban/sabtenam/" className="nav-cta" onClick={() => setOpen(false)}>
            Create your workspace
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
            <span className="brand-mark" aria-hidden="true">
              <Check size={14} strokeWidth={3} />
            </span>
            {brand.name}
          </p>
          <p className="foot-tag">{brand.tagline}</p>
          <div className="foot-demo">
            <DemoFooter siteName={brand.name} lang="en" />
          </div>
        </div>
        <div>
          <p className="foot-title">Pages</p>
          {nav.map((n) => (
            <Link key={n.href} href={n.href}>
              {n.label}
            </Link>
          ))}
          <Link href="/en/taskban/sabtenam/">Sign up</Link>
        </div>
        <div>
          <p className="foot-title">Contact</p>
          <a href={`mailto:${brand.email}`} dir="ltr" style={{ textAlign: "start" }}>
            {brand.email}
          </a>
          <a href="tel:02191002284">{brand.phone}</a>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 6 }}>{brand.hours}</p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- product-environment mocks ---------- */

function MockChrome({ url, user }: { url: string; user: string }) {
  return (
    <div className="mock-bar">
      <span className="mock-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="mock-url">{url}</span>
      <span className="mock-user">
        <i aria-hidden="true">{user}</i>
      </span>
    </div>
  );
}

function MockShell({ side, children }: { side: string[]; children: React.ReactNode }) {
  return (
    <div className="m-shell">
      <div className="m-side" aria-hidden="true">
        <b>{mockList.project}</b>
        {side.map((s, i) => (
          <i key={s} className={i === 1 ? "on" : undefined}>
            {s}
          </i>
        ))}
      </div>
      <div className="m-main" aria-hidden="true">
        {children}
      </div>
    </div>
  );
}

export function TaskListMock() {
  return (
    <div className="m-main">
      <div className="m-title">
        Tasks
        <i>3 tasks due this week</i>
      </div>
      {mockList.groups.map((g) => (
        <div key={g.label} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span className="m-group">{g.label}</span>
          {g.rows.map((r) => (
            <div key={r.title} className={cn("mrow", r.done && "done", r.hot && "hot")}>
              <span className="mcheck" />
              <span className="mtext">{r.title}</span>
              <span className="mtag">{r.tag}</span>
              <span className="mdue">{r.due}</span>
              <span className="mava">{r.who}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function KanbanMock() {
  return (
    <div className="m-cols">
      {mockKanban.cols.map((c, ci) => (
        <div key={c.name} className="m-col">
          <span className="m-col-h">
            {c.name}
            <i>{c.count}</i>
          </span>
          {c.cards.map((k) => (
            <div key={k.title} className="mcard">
              <span className="mcard-t">{k.title}</span>
              <span className="mcard-meta">
                <span className="mtag">{k.tag}</span>
                <span className="mava" style={{ background: ci === 1 ? "var(--accent)" : undefined }}>
                  {k.who}
                </span>
              </span>
              <span className="mdue">{k.due}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function ReportMock() {
  const max = Math.max(...mockReport.bars.map((b) => b.done + b.rest));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="m-stats">
        <span className="m-stat">
          <b>18</b>
          <span>of 24 tasks completed</span>
        </span>
        <span className="m-legend">
          <span>
            <i style={{ background: "var(--accent)" }} />
            Completed
          </span>
          <span>
            <i style={{ background: "var(--line)" }} />
            Remaining
          </span>
        </span>
      </div>
      <div className="m-chart" aria-hidden="true">
        {mockReport.bars.map((b, i) => (
          <span className="bar" key={i}>
            {b.rest > 0 ? (
              <i className="b-rest" style={{ height: `${(b.rest / max) * 62}%` }} />
            ) : null}
            {b.done > 0 ? (
              <i className="b-done" style={{ height: `${(b.done / max) * 100}%` }} />
            ) : null}
          </span>
        ))}
      </div>
      <div className="m-chart-days" aria-hidden="true">
        {mockReport.days.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="m-members">
        {mockReport.members.map((m, i) => (
          <span className="m-member" key={m.name}>
            {m.name}
            <span className="track">
              <span className="fill" style={{ width: `${m.pct}%`, background: i === 0 ? "var(--accent)" : "var(--line)" }} />
            </span>
            <span className="pct">{m.pct}%</span>
          </span>
        ))}
      </div>
    </div>
  );
}

const heroSide = ["Tasks", "Product branding", "Weekly syncs", "2026 roadmap"];

export function HeroMock() {
  const items = [
    {
      id: "list",
      label: "List",
      content: (
        <div className="tsk-pop">
          <MockShell side={heroSide}>
            <TaskListMock />
          </MockShell>
        </div>
      ),
    },
    {
      id: "kanban",
      label: "Board",
      content: (
        <div className="tsk-pop">
          <MockShell side={heroSide}>
            <KanbanMock />
          </MockShell>
        </div>
      ),
    },
    {
      id: "report",
      label: "Report",
      content: (
        <div className="tsk-pop">
          <MockShell side={heroSide}>
            <ReportMock />
          </MockShell>
        </div>
      ),
    },
  ];
  return (
    <div className="mock">
      <MockChrome url={`${brand.domain}/work`} user="M" />
      <Tabs
        items={items}
        label="Preview of the Taskban workspace"
        listClass="mock-tabs"
        tabClass="mock-tab"
        defaultTab="list"
      />
    </div>
  );
}

/* full mock for the features page (no browser chrome) */
export function FeatureMock({ kind }: { kind: "board" | "team" | "control" }) {
  return (
    <div className="mock" role="img" aria-label="Miniature preview of the Taskban workspace">
      <div className="mock-body">
        {kind === "board" ? <TaskListMock /> : kind === "team" ? <TeamMock /> : <ReportMock />}
      </div>
    </div>
  );
}

/* on-task discussion mock — for the "Team collaboration" tab */
export function TeamMock() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="m-title">
        Task: “Translating the guide pages”
        <i>Due Tuesday</i>
      </div>
      <div className="m-cmt">
        <span className="mava b">M</span>
        <div className="m-bubble">
          I&apos;ve drafted the pricing page copy — should I simplify the plan table or keep it thorough?
          <i className="meta">Maryam — yesterday, 4:40 PM</i>
        </div>
      </div>
      <div className="m-cmt">
        <span className="mava c">S</span>
        <div className="m-bubble">
          Keep it thorough — it will serve us better for the Monday review.
          <i className="meta">Sahar — today, 9:15 AM</i>
        </div>
      </div>
      <div className="m-attach">
        <Paperclip size={13} aria-hidden="true" />
        pricing-page-draft.pdf — 120 KB
      </div>
      <div className="m-input">Write a comment…</div>
    </div>
  );
}

/* simple icon lists — for server pages */
export function IncludedList({ items }: { items: string[] }) {
  return (
    <ul className="cap-points">
      {items.map((it) => (
        <li key={it}>
          <Check size={15} aria-hidden="true" />
          {it}
        </li>
      ))}
    </ul>
  );
}

export function DocsGrid() {
  return (
    <div className="docs-grid">
      {docs.map((d) => {
        const Icon = docIcons[d.icon] ?? ListChecks;
        return (
          <div className="doc" key={d.title}>
            <span className="ic">
              <Icon size={18} aria-hidden="true" />
            </span>
            <h3>{d.title}</h3>
            <p>{d.text}</p>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- home hero ---------- */

export function Hero() {
  return (
    <div className="u-container hero">
      <div className="hero-copy">
        <span className="label">Team task management for Iranian teams</span>
        <h1>
          {hero.title[0]}
          <br />
          {hero.title[1]}
        </h1>
        <p className="lead">{hero.lead}</p>
        <div className="hero-cta">
          {hero.ctas.map((c, i) => (
            <Link key={c.href} href={c.href} className={i === 0 ? "btn btn-solid" : "btn btn-line"}>
              {c.label}
            </Link>
          ))}
        </div>
        <div className="hero-meta">
          <span>
            <Timer size={15} aria-hidden="true" />
            {hero.meta[0]}
          </span>
          <span>
            <Wallet size={15} aria-hidden="true" />
            {hero.meta[1]}
          </span>
          <span>
            <ShieldCheck size={15} aria-hidden="true" />
            {hero.meta[2]}
          </span>
        </div>
      </div>
      <Reveal>
        <HeroMock />
      </Reveal>
    </div>
  );
}

/* ---------- home: capability mini mocks ---------- */

function MiniList() {
  return (
    <div className="mini" role="img" aria-label="Sample list of this week's tasks">
      <div className="mini-h">
        This week&apos;s tasks
        <i>5 tasks</i>
      </div>
      <div className="mrow hot">
        <span className="mcheck" />
        <span className="mtext">Review the pricing page design</span>
        <span className="mtag">Design</span>
        <span className="mdue">Tue</span>
        <span className="mava b">S</span>
      </div>
      <div className="mrow">
        <span className="mcheck" />
        <span className="mtext">Draft the homepage copy</span>
        <span className="mtag">Content</span>
        <span className="mdue">Wed</span>
        <span className="mava">M</span>
      </div>
      <div className="mrow done">
        <span className="mcheck" />
        <span className="mtext">Sync with the support team</span>
        <span className="mtag">Alignment</span>
        <span className="mdue">Done</span>
        <span className="mava c">N</span>
      </div>
    </div>
  );
}

function MiniKanban() {
  return (
    <div className="mini" role="img" aria-label="Sample board view with three sections">
      <div className="mini-h">
        Project sections
        <i>3 sections</i>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>
        {mockKanban.cols.slice(0, 3).map((c) => (
          <div key={c.name} className="m-col" style={{ minHeight: 118, padding: 6 }}>
            <span className="m-col-h" style={{ fontSize: 11 }}>
              {c.name}
              <i>{c.count}</i>
            </span>
            {c.cards.slice(0, 2).map((k) => (
              <div key={k.title} className="mcard" style={{ fontSize: 11, gap: 4 }}>
                <span className="mcard-t">{k.title}</span>
                <span className="mdue" style={{ fontSize: 10 }}>
                  {k.due}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function MiniChart() {
  const bars = [3, 4, 2, 5, 4, 1, 0];
  const max = 5;
  return (
    <div className="mini" role="img" aria-label="Sample weekly bar report">
      <div className="mini-h">
        Week in review
        <i>19 tasks</i>
      </div>
      <div className="m-chart" style={{ height: 88 }}>
        {bars.map((b, i) => (
          <span className="bar" key={i}>
            {i === 5 ? <i className="b-rest" style={{ height: "20%" }} /> : null}
            <i className="b-done" style={{ height: `${(b / max) * 100}%` }} />
          </span>
        ))}
      </div>
      <div className="m-chart-days">
        {mockReport.days.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
    </div>
  );
}

export function Capabilities() {
  const minis = [MiniList, MiniKanban, MiniChart];
  return (
    <div>
      {capabilities.map((c, i) => {
        const Icon = capIcons[c.icon] ?? ListChecks;
        const Mini = minis[i] ?? MiniList;
        return (
          <div className={cn("cap", i % 2 === 1 && "flip")} key={c.title}>
            <div className="cap-copy">
              <span className="ic" style={{ width: 36, height: 36, borderRadius: 10, background: "var(--surface-2)", display: "grid", placeItems: "center", color: "var(--accent)", marginBottom: 12 }}>
                <Icon size={18} aria-hidden="true" />
              </span>
              <h3>{c.title}</h3>
              <p>{c.text}</p>
              <ul className="cap-points">
                {c.points.map((pt) => (
                  <li key={pt}>
                    <Check size={15} aria-hidden="true" />
                    {pt}
                  </li>
                ))}
              </ul>
            </div>
            <Mini />
          </div>
        );
      })}
    </div>
  );
}

/* ---------- pricing ---------- */

export function PricingPanel() {
  const [annual, setAnnual] = useState(false);

  const price = (p: Plan) => (annual ? p.monthly * 10 : p.monthly);
  const unit = annual ? billingCopy.perYear : billingCopy.perMonth;

  const faqItems: AccordionItem[] = pricingFaqs.map((f) => ({
    id: f.id,
    title: (
      <span
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          width: "100%",
        }}
      >
        {f.title}
        <Plus size={17} aria-hidden="true" />
      </span>
    ),
    content: <p>{f.content}</p>,
  }));

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <div className="bill" role="group" aria-label="Billing period">
          <button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)}>
            {billingCopy.monthly}
          </button>
          <button type="button" aria-pressed={annual} onClick={() => setAnnual(true)}>
            {billingCopy.annual}
          </button>
        </div>
        <span aria-live="polite" className="bill-note">
          {annual ? `${billingCopy.annualNote} — plan prices shown for 12 months` : "Prices in tomans, paid through an Iranian bank gateway"}
        </span>
      </div>

      <div className="plans">
        {plans.map((p) => (
          <div className={cn("plan", p.id === "tim" && "plan-hot")} key={p.id}>
            {p.id === "tim" ? <span className="plan-flag">Best for growing teams</span> : null}
            <h3>{p.name}</h3>
            <p className="pitch">{p.pitch}</p>
            <div aria-live="polite">
              <div className="price">
                {tomanEn(price(p))}
                <small>{unit}</small>
              </div>
              {annual ? (
                <div className="save">You save {tomanEn(p.monthly * 2)} — two months free</div>
              ) : (
                <div className="save" style={{ background: "var(--surface-2)", color: "var(--muted)" }}>
                  Pay annually, get two months free
                </div>
              )}
            </div>
            <ul>
              {p.features.map((f) => (
                <li key={f}>
                  <Check size={15} aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
            <Link
              href="/en/taskban/sabtenam/"
              className={p.id === "tim" ? "btn btn-solid" : "btn btn-line"}
            >
              Choose {p.name}
            </Link>
            <p className="plan-note">{p.note}</p>
          </div>
        ))}
      </div>

      <div className="cmp-wrap">
        <table className="cmp">
          <caption className="u-visually-hidden">Taskban&apos;s three plans compared across ten features</caption>
          <thead>
            <tr>
              <th scope="col">Feature</th>
              {plans.map((p) => (
                <th scope="col" key={p.id}>
                  {p.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {compare.map((row) => (
              <tr key={row.field}>
                <td>{row.field}</td>
                {row.values.map((v, i) => (
                  <td key={i}>
                    {v === "yes" ? (
                      <span className="yn yes" role="img" aria-label="Included">
                        <Check size={17} aria-hidden="true" />
                      </span>
                    ) : v === "no" ? (
                      <span className="yn no" role="img" aria-label="Not included">
                        <Minus size={17} aria-hidden="true" />
                      </span>
                    ) : (
                      v
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: "clamp(40px, 6vw, 64px)" }}>
        <h2 style={{ marginBottom: 18 }}>Pricing FAQs</h2>
        <div className="faq">
          <Accordion items={faqItems} titleClass="acc-title" panelClass="acc-panel" itemClass="acc-item" />
        </div>
      </div>
    </div>
  );
}

/* ---------- sabtenam: demo signup flow ---------- */

type UsernameError = keyof typeof signupCopy.errors;

function validateUsername(raw: string): UsernameError | null {
  const v = raw.trim();
  if (v.length === 0) return "usernameEmpty";
  if (v.length < 3) return "usernameShort";
  if (!/^[a-z0-9][a-z0-9-]{2,29}$/.test(v)) return "usernameBad";
  return null;
}

export function SignupFlow() {
  const [step, setStep] = useState(1);
  const [team, setTeam] = useState("");
  const [username, setUsername] = useState("");
  const [planId, setPlanId] = useState(plans[1].id);
  const [tried, setTried] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [, setSpaces] = useLocalStorage<Array<{ code: string }>>("taskban.spaces", []);

  const teamError = tried && step === 1 && team.trim().length < 2 ? signupCopy.errors.team : undefined;
  const userErr = useMemo(() => (tried && step === 2 ? validateUsername(username) : null), [tried, step, username]);
  const userError = userErr ? signupCopy.errors[userErr] : undefined;
  const plan = plans.find((p) => p.id === planId) ?? plans[1];

  const next = () => {
    if (step === 1) {
      setTried(true);
      if (team.trim().length < 2) return;
      setTried(false);
      setStep(2);
      return;
    }
    if (step === 2) {
      setTried(true);
      if (validateUsername(username) !== null) return;
      setTried(false);
      setStep(3);
      return;
    }
    const c = makeCode("TB", false);
    setCode(c);
    setSpaces([{ code: c }]);
    setStep(4);
  };

  const back = () => {
    setTried(false);
    setStep((s) => Math.max(1, s - 1));
  };

  const restart = () => {
    setTeam("");
    setUsername("");
    setPlanId(plans[1].id);
    setTried(false);
    setCode(null);
    setStep(1);
  };

  const stepper = (
    <div className="stepper" aria-label="Sign-up steps">
      {signupCopy.steps.map((s, i) => {
        const n = i + 1;
        const state = step === n ? "step" : step > n ? "done" : undefined;
        return (
          <div key={s} className={cn("stepper-item", state === "done" && "done")} aria-current={state === "step" ? "step" : undefined}>
            <span className="dot" aria-hidden="true">
              {state === "done" ? <Check size={14} /> : n}
            </span>
            {s}
          </div>
        );
      })}
    </div>
  );

  if (step === 4 && code) {
    const initial = team.trim().charAt(0).toUpperCase() || "T";
    return (
      <div className="tsk-pop">
        <div
          className="ws"
          role="img"
          aria-label={`Workspace preview for ${team} at ${brand.domain}/${username}`}
        >
          <MockChrome url={`${brand.domain}/${username}`} user={initial} />
          <div className="ws-body">
            <div className="ws-side" aria-hidden="true">
              <div className="ws-team">
                <i>{initial}</i>
                <b>{team}</b>
              </div>
              <i className="ti on">First project</i>
              <i className="ti">Team sync</i>
              <i className="ti">Reports</i>
              <i className="ti">Settings</i>
            </div>
            <div className="ws-main" aria-hidden="true">
              <div className="ws-head">
                <h3>First project · {team}</h3>
                <span className="ws-chip">
                  Plan: <b>{plan.name}</b>
                </span>
              </div>
              <div className="mrow">
                <span className="mcheck" />
                <span className="mtext">Write the week-one goals</span>
                <span className="mtag">Setup</span>
                <span className="mdue">This week</span>
                <span className="mava">{initial}</span>
              </div>
              <div className="mrow hot" style={{ marginTop: 8 }}>
                <span className="mcheck" />
                <span className="mtext">Invite teammates with the invite link</span>
                <span className="mtag">Team</span>
                <span className="mdue">Tomorrow</span>
                <span className="mava b">{initial}</span>
              </div>
              <div className="mrow" style={{ marginTop: 8 }}>
                <span className="mcheck" />
                <span className="mtext">Create the To do and Done sections</span>
                <span className="mtag">Board</span>
                <span className="mdue">Next week</span>
                <span className="mava c">{initial}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="ok-note" role="status" style={{ marginTop: 18 }}>
          <p>
            {signupCopy.done.title} — {signupCopy.done.codeLabel}: <b>{code}</b>
          </p>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 6 }}>{signupCopy.done.text}</p>
        </div>
        <p className="demo-note" style={{ marginTop: 14 }}>
          {signupCopy.demoNote}
        </p>
        <button type="button" className="btn btn-line" style={{ marginTop: 16 }} onClick={restart}>
          {signupCopy.done.restart}
        </button>
      </div>
    );
  }

  return (
    <div className="su-grid">
      <div>
        {stepper}
        <p className="demo-note" style={{ marginTop: 16 }}>
          {signupCopy.demoNote}
        </p>
      </div>
      <div className="su-form" aria-live="polite">
        {step === 1 ? (
          <div className="tsk-pop">
            <h2>{signupCopy.fields.team}</h2>
            <Field label={signupCopy.fields.team} error={teamError} required>
              <input
                className="u-input"
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                placeholder={signupCopy.fields.teamPh}
                autoComplete="organization"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    next();
                  }
                }}
              />
            </Field>
            <p className="hint">{signupCopy.fields.teamHint}</p>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="tsk-pop">
            <h2>{signupCopy.fields.username}</h2>
            <Field label={signupCopy.fields.username} error={userError} required>
              <input
                className="u-input"
                dir="ltr"
                style={{ textAlign: "left" }}
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                autoComplete="off"
                spellCheck={false}
                placeholder="team-name"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    next();
                  }
                }}
              />
            </Field>
            <p className="livedir" aria-live="polite">
              {brand.domain}/<b>{username || "…"}</b>
            </p>
            <p className="hint">{signupCopy.fields.usernameHint}</p>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="tsk-pop">
            <h2>{signupCopy.fields.plan}</h2>
            <div className="plan-pick" role="radiogroup" aria-label={signupCopy.fields.plan}>
              {plans.map((p) => (
                <label className="plan-opt" key={p.id}>
                  <input
                    type="radio"
                    name="plan"
                    value={p.id}
                    checked={planId === p.id}
                    onChange={() => setPlanId(p.id)}
                  />
                  <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                    <span className="po-name">{p.name}</span>
                    <span className="hint">{p.pitch}</span>
                  </span>
                  <span className="po-price">{tomanEn(p.monthly)} / month</span>
                </label>
              ))}
            </div>
            <p className="hint">
              You can switch plans later; the price difference is prorated by day.
            </p>
          </div>
        ) : null}

        <div className="su-nav">
          {step > 1 ? (
            <button type="button" className="btn btn-line" onClick={back}>
              {signupCopy.back}
            </button>
          ) : (
            <span />
          )}
          <button type="button" className="btn btn-solid" onClick={next}>
            {step === 3 ? signupCopy.finish : signupCopy.next}
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- contact form ---------- */

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState(contactCopy.topics[0]);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);
  const [, setMsgs] = useLocalStorage<Array<{ code: string }>>("taskban.messages", []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Please enter your full name.";
    if (!isEmail(email)) errs.email = "That email address doesn't look valid.";
    if (message.trim().length < 15) errs.message = "Add a few more sentences so we can give you a precise answer.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("TKB", false);
    setMsgs([{ code: c }]);
    setCode(c);
  };

  if (code) {
    return (
      <div className="ok-note" role="status">
        <p>
          Your message is in. Reference code: <b>{code}</b>
        </p>
        <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 6 }}>
          We usually reply within one business day. Your topic (“{topic}”) has been logged.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="Name" error={errors.name} required>
        <input
          className="u-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
        />
      </Field>
      <Field label="Email" error={errors.email} required>
        <input
          className="u-input"
          type="email"
          dir="ltr"
          style={{ textAlign: "left" }}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
      </Field>
      <Field label="Topic">
        <select className="u-select" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {contactCopy.topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field label="Message" error={errors.message} required>
        <textarea
          className="u-textarea"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        Send message
      </button>
      <p className="hint">{contactCopy.formNote}</p>
    </form>
  );
}

/* ---------- shared bits for pages ---------- */

export function QuickSteps() {
  return (
    <div className="steps-grid">
      {quickSteps.map((s) => (
        <div className="step-card" key={s.num}>
          <span className="num">{s.num}</span>
          <h3>{s.title}</h3>
          <p>{s.text}</p>
        </div>
      ))}
    </div>
  );
}

export function CtaBand() {
  return (
    <section className="band">
      <div className="u-container band-in">
        <div>
          <h2>{ctaBand.title}</h2>
          <p>{ctaBand.text}</p>
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link href={ctaBand.primary.href} className="btn btn-solid">
            {ctaBand.primary.label}
          </Link>
          <Link href={ctaBand.secondary.href} className="btn btn-line">
            {ctaBand.secondary.label}
          </Link>
        </div>
      </div>
    </section>
  );
}

/* for the features page: three tabs with real mocks */
export function FeatureTabsPanel() {
  const items = featureTabs.map((t) => ({
    id: t.id,
    label: t.label,
    content: (
      <div className="feat-panel tsk-pop">
        <div>
          <h2>{t.head}</h2>
          <p className="lead">{t.lead}</p>
          <div className="feat-list">
            {t.items.map((it, i) => {
              const icons = featIcons[t.id] ?? [];
              const Icon = icons[i] ?? ListChecks;
              return (
                <div className="feat-item" key={it.title}>
                  <span className="ic">
                    <Icon size={17} aria-hidden="true" />
                  </span>
                  <div>
                    <h3>{it.title}</h3>
                    <p>{it.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <FeatureMock kind={t.id as "board" | "team" | "control"} />
      </div>
    ),
  }));
  return (
    <Tabs
      items={items}
      label="Taskban feature groups"
      listClass="feat-tabs"
      tabClass="feat-tab"
      defaultTab="board"
    />
  );
}
