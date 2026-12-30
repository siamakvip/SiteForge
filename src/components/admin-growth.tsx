"use client";

// Admin → Growth — central management for the Growth & Offers Engine
// (spec §13). Tabs: Overview / Offers / Segments / Campaigns / Analytics /
// Placements / Settings. English-only by convention (all admin UI is).
// Every mutation goes through /api/admin/growth/* which re-validates
// server-side and writes a GrowthAudit row.

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Plus, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── api helper ──────────────────────────────────────────────────────────────

type ApiResult = { status: number; json: any };

async function api(method: string, path: string, body?: unknown): Promise<ApiResult> {
  const res = await fetch(path, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

const inputCls =
  "w-full rounded-lg border border-line bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-400";
const labelCls = "mb-1 block text-[11px] font-medium text-slate-400";
const cardCls = "rounded-2xl border border-line bg-surface/60 p-5";
const thCls = "px-3 py-2 text-start text-[11px] font-semibold uppercase tracking-wide text-slate-500";
const tdCls = "border-t border-line/60 px-3 py-2.5 text-sm text-slate-300";

type FieldErrors = Record<string, string>;

function ErrorList({ errors }: { errors: FieldErrors }) {
  const entries = Object.entries(errors);
  if (entries.length === 0) return null;
  return (
    <ul className="mb-3 space-y-1 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
      {entries.map(([field, msg]) => (
        <li key={field}>
          <b>{field}</b>: {msg}
        </li>
      ))}
    </ul>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {children}
    </div>
  );
}

// ─── shared enums (mirrors src/modules/growth/validation.ts) ─────────────────

const OFFER_TYPES = ["UPSELL", "CROSS_SELL", "DISCOUNT", "BUNDLE", "UPGRADE", "TRIAL", "FEATURE_DISCOVERY", "RETENTION", "RENEWAL_REMINDER", "USAGE_UPGRADE"];
const OFFER_STATUSES = ["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"];
const PRODUCT_KINDS = ["none", "catalog", "plan", "domain"];
const CONVERSION_GOALS = ["PURCHASE_PLAN", "PURCHASE_DOMAIN", "PURCHASE_AI_CREDITS", "WALLET_TOPUP", "FEATURE_ADOPTION", "CUSTOM"];
const CAMPAIGN_STATUSES = ["DRAFT", "SCHEDULED", "ACTIVE", "PAUSED", "COMPLETED", "ARCHIVED"];

type PlacementInfo = { id: string; phase: number; label: string; hint: string };

type OfferRow = {
  id: string; slug: string; type: string; status: string;
  campaignId: string | null; campaignSlug: string | null; campaignStatus: string | null;
  titleEn: string; titleFa: string; descEn: string | null; descFa: string | null;
  internalNote: string | null; icon: string | null;
  productKind: string; productSku: string | null; productRef: string | null;
  repurchasable: boolean; placements: string[];
  audienceJson: { segments?: string[]; rules?: unknown } | null;
  exclusionJson: unknown; priority: number; essential: boolean;
  essentialReason: string | null;
  ruleValid: boolean; ruleError: string | null;
  startAt: string | null; endAt: string | null; maxImpressions: number | null;
  frequencyJson: Record<string, number> | null;
  ctaEn: string | null; ctaFa: string | null; ctaHref: string | null;
  discountJson: unknown; conversionGoal: string | null;
  metrics: Record<string, number>;
};

type SegmentRow = {
  id: string; slug: string; nameEn: string; nameFa: string;
  descriptionEn: string | null; descriptionFa: string | null;
  isSystem: boolean; active: boolean; definitionJson: unknown;
};

type CampaignRow = {
  id: string; slug: string; name: string; description: string | null;
  status: string; conversionGoal: string | null;
  startAt: string | null; endAt: string | null;
  frequencyJson: Record<string, number> | null; offerCount?: number;
};

type AnalyticsData = {
  from: string; to: string; groupBy: string;
  totals: Record<string, number | string | null>;
  rows: Array<Record<string, string | number | null>>;
};

// ─── root panel ──────────────────────────────────────────────────────────────

type Tab = "overview" | "offers" | "segments" | "campaigns" | "promotions" | "essential" | "analytics" | "placements" | "settings";

const TABS: Tab[] = ["overview", "offers", "segments", "campaigns", "promotions", "essential", "analytics", "placements", "settings"];

export function AdminGrowthPanel() {
  const [tab, setTab] = useState<Tab>("overview");
  const [reloadKey, setReloadKey] = useState(0);
  const [placements, setPlacements] = useState<PlacementInfo[]>([]);

  useEffect(() => {
    void api("GET", "/api/admin/growth/overview").then((r) => {
      if (r.status === 200 && Array.isArray(r.json?.placements)) setPlacements(r.json.placements);
    });
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Growth &amp; Offers</h1>
          <p className="mt-1 text-sm text-slate-400">
            Central engine for offers, targeting, frequency caps and funnel analytics.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-xs text-slate-300 hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors",
              tab === t ? "btn-grad text-white" : "border border-line text-slate-400 hover:text-white"
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "overview" && <OverviewTab placements={placements} reloadKey={reloadKey} />}
      {tab === "offers" && <OffersTab placements={placements} reloadKey={reloadKey} onSaved={() => setReloadKey((k) => k + 1)} />}
      {tab === "segments" && <SegmentsTab reloadKey={reloadKey} onSaved={() => setReloadKey((k) => k + 1)} />}
      {tab === "campaigns" && <CampaignsTab reloadKey={reloadKey} onSaved={() => setReloadKey((k) => k + 1)} />}
      {tab === "promotions" && <PromotionsTab reloadKey={reloadKey} onSaved={() => setReloadKey((k) => k + 1)} />}
      {tab === "essential" && <EssentialTab reloadKey={reloadKey} />}
      {tab === "analytics" && <AnalyticsTab reloadKey={reloadKey} />}
      {tab === "placements" && <PlacementsTab placements={placements} />}
      {tab === "settings" && <SettingsTab />}
    </div>
  );
}

// ─── overview ────────────────────────────────────────────────────────────────

function OverviewTab({ placements, reloadKey }: { placements: PlacementInfo[]; reloadKey: number }) {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    void api("GET", "/api/admin/growth/overview").then((r) => {
      if (r.status === 200) setData(r.json);
    });
  }, [reloadKey]);

  if (!data) return <p className="text-sm text-slate-400">Loading…</p>;
  const t7 = data.last7 ?? {};
  const fmtRate = (v: unknown) => (typeof v === "number" ? `${Math.round(v * 100)}%` : "—");

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "Active offers", value: data.activeOffers },
          { label: "Active segments", value: data.totalSegments },
          { label: "Live campaigns", value: data.activeCampaigns },
          { label: "Impressions (7d)", value: t7.impressions ?? 0 },
        ].map((c) => (
          <div key={c.label} className={cardCls}>
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{c.label}</p>
            <p className="mt-2 text-2xl font-extrabold text-white">{String(c.value ?? 0)}</p>
          </div>
        ))}
      </div>

      <div className={cardCls}>
        <h2 className="mb-3 text-sm font-bold text-white">Funnel — last 7 days</h2>
        <div className="grid gap-3 text-sm text-slate-300 sm:grid-cols-6">
          <p>Served: <b className="text-white">{t7.served ?? 0}</b></p>
          <p>Impressions: <b className="text-white">{t7.impressions ?? 0}</b></p>
          <p>Clicks: <b className="text-white">{t7.clicks ?? 0}</b></p>
          <p>CTR: <b className="text-white">{fmtRate(t7.ctr)}</b></p>
          <p>Dismissed: <b className="text-white">{t7.dismissed ?? 0}</b></p>
          <p>Conversions: <b className="text-white">{t7.conversions ?? 0}</b></p>
        </div>
        {(t7.revenueMinor ?? "0") !== "0" ? (
          <p className="mt-2 text-xs text-slate-500">Attributed revenue (minor units): {String(t7.revenueMinor)}</p>
        ) : null}
      </div>

      <div className={cardCls}>
        <h2 className="mb-3 text-sm font-bold text-white">Top offers by impressions (7d)</h2>
        {data.topOffers?.length ? (
          <ul className="space-y-1.5 text-sm">
            {data.topOffers.map((o: { offerId: string; impressions: number }) => (
              <li key={o.offerId} className="flex justify-between text-slate-300">
                <span className="font-mono text-xs text-indigo-300">{o.offerId}</span>
                <span>{o.impressions}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">No impressions recorded yet.</p>
        )}
      </div>

      <p className="text-xs text-slate-500">
        Registered placements: {placements.map((p) => p.id).join(", ") || "…"}
      </p>
    </div>
  );
}

// ─── offers ──────────────────────────────────────────────────────────────────

type OfferForm = {
  id?: string;
  slug: string; type: string; status: string;
  titleEn: string; titleFa: string; descEn: string; descFa: string;
  internalNote: string; icon: string;
  productKind: string; productSku: string; productRef: string;
  repurchasable: boolean; essential: boolean; essentialReason: string;
  placements: string[];
  audienceSegments: string[];
  audienceRules: string; exclusionRules: string;
  priority: number; startAt: string; endAt: string;
  maxImpressions: string;
  perDay: string; perWeek: string; cooldownHours: string; dismissDays: string;
  ctaEn: string; ctaFa: string; ctaHref: string;
  conversionGoal: string; campaignId: string;
  discountJson: string;
};

const emptyOffer: OfferForm = {
  slug: "", type: "UPSELL", status: "DRAFT",
  titleEn: "", titleFa: "", descEn: "", descFa: "",
  internalNote: "", icon: "sparkles",
  productKind: "none", productSku: "", productRef: "",
  repurchasable: false, essential: false, essentialReason: "",
  placements: ["dashboard"],
  audienceSegments: [], audienceRules: "", exclusionRules: "",
  priority: 0, startAt: "", endAt: "",
  maxImpressions: "",
  perDay: "", perWeek: "", cooldownHours: "", dismissDays: "",
  ctaEn: "", ctaFa: "", ctaHref: "",
  conversionGoal: "", campaignId: "",
  discountJson: "",
};

function offerToForm(o: OfferRow, segments: SegmentRow[]): OfferForm {
  const known = new Set(segments.map((s) => s.slug));
  const freq = o.frequencyJson ?? {};
  const num = (v: unknown) => (typeof v === "number" ? String(v) : "");
  return {
    id: o.id, slug: o.slug, type: o.type, status: o.status,
    titleEn: o.titleEn, titleFa: o.titleFa,
    descEn: o.descEn ?? "", descFa: o.descFa ?? "",
    internalNote: o.internalNote ?? "", icon: o.icon ?? "",
    productKind: o.productKind, productSku: o.productSku ?? "", productRef: o.productRef ?? "",
    repurchasable: o.repurchasable, essential: o.essential,
    essentialReason: o.essentialReason ?? "",
    placements: o.placements,
    audienceSegments: (o.audienceJson?.segments ?? []).filter((s) => known.has(s)),
    audienceRules: o.audienceJson?.rules ? JSON.stringify(o.audienceJson.rules, null, 2) : "",
    exclusionRules: o.exclusionJson ? JSON.stringify(o.exclusionJson, null, 2) : "",
    priority: o.priority,
    startAt: o.startAt ? o.startAt.slice(0, 16) : "",
    endAt: o.endAt ? o.endAt.slice(0, 16) : "",
    maxImpressions: o.maxImpressions === null || o.maxImpressions === undefined ? "" : String(o.maxImpressions),
    perDay: num(freq.perDay), perWeek: num(freq.perWeek),
    cooldownHours: num(freq.cooldownHours), dismissDays: num(freq.dismissDays),
    ctaEn: o.ctaEn ?? "", ctaFa: o.ctaFa ?? "", ctaHref: o.ctaHref ?? "",
    conversionGoal: o.conversionGoal ?? "", campaignId: o.campaignId ?? "",
    discountJson: o.discountJson ? JSON.stringify(o.discountJson, null, 2) : "",
  };
}

function formToPayload(f: OfferForm): Record<string, unknown> {
  const optNum = (v: string) => (v.trim() === "" ? null : Number(v));
  const dateOrNull = (v: string) => (v.trim() === "" ? null : new Date(v).toISOString());
  const freq: Record<string, number> = {};
  for (const [k, v] of [["perDay", f.perDay], ["perWeek", f.perWeek], ["cooldownHours", f.cooldownHours], ["dismissDays", f.dismissDays]] as const) {
    const n = optNum(v);
    if (n !== null && Number.isFinite(n) && n > 0) freq[k] = n;
  }
  const audience: Record<string, unknown> = {};
  if (f.audienceSegments.length > 0) audience.segments = f.audienceSegments;
  const rulesText = f.audienceRules.trim();
  if (rulesText) {
    try {
      audience.rules = JSON.parse(rulesText);
    } catch {
      // keep invalid JSON out — server re-validates and reports
      audience.rules = rulesText; // will fail server-side validation with a clear error
    }
  }
  const payload: Record<string, unknown> = {
    slug: f.slug.trim(), type: f.type, status: f.status,
    titleEn: f.titleEn.trim(), titleFa: f.titleFa.trim(),
    descEn: f.descEn.trim() || null, descFa: f.descFa.trim() || null,
    internalNote: f.internalNote.trim() || null,
    icon: f.icon.trim() || null,
    productKind: f.productKind,
    productSku: f.productSku.trim() || null,
    productRef: f.productRef.trim() || null,
    repurchasable: f.repurchasable, essential: f.essential,
    essentialReason: f.essential === true && f.essentialReason.trim() !== "" ? f.essentialReason.trim() : null,
    placements: f.placements,
    audienceJson: Object.keys(audience).length > 0 ? audience : null,
    exclusionJson: f.exclusionRules.trim() ? safeJson(f.exclusionRules, "INVALID_JSON_MARKER") : null,
    priority: Number(f.priority) || 0,
    startAt: dateOrNull(f.startAt), endAt: dateOrNull(f.endAt),
    maxImpressions: optNum(f.maxImpressions),
    frequencyJson: Object.keys(freq).length > 0 ? freq : null,
    ctaEn: f.ctaEn.trim() || null, ctaFa: f.ctaFa.trim() || null,
    ctaHref: f.ctaHref.trim() || null,
    conversionGoal: f.conversionGoal || null,
    campaignId: f.campaignId || null,
    discountJson: f.discountJson.trim() ? safeJson(f.discountJson, "INVALID_JSON_MARKER") : null,
  };
  return payload;
}

function safeJson(text: string, fallback: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
}

function OffersTab({ placements, reloadKey, onSaved }: { placements: PlacementInfo[]; reloadKey: number; onSaved: () => void }) {
  // offers === null → first load in flight (never a flash of empty state)
  const [offers, setOffers] = useState<OfferRow[] | null>(null);
  const [segments, setSegments] = useState<SegmentRow[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [form, setForm] = useState<OfferForm | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{ placement: string; email: string; result: any } | null>(null);

  const load = useCallback(async () => {
    const [o, s, c] = await Promise.all([
      api("GET", "/api/admin/growth/offers"),
      api("GET", "/api/admin/growth/segments"),
      api("GET", "/api/admin/growth/campaigns"),
    ]);
    return { o, s, c };
  }, []);

  const apply = useCallback((r: { o: ApiResult; s: ApiResult; c: ApiResult }) => {
    if (r.o.status === 200) setOffers(r.o.json.offers ?? []);
    if (r.s.status === 200) setSegments(r.s.json.segments ?? []);
    if (r.c.status === 200) setCampaigns(r.c.json.campaigns ?? []);
  }, []);

  // Handler-triggered reload (event callbacks may setState freely).
  const refresh = useCallback(() => {
    void load().then((r) => apply(r));
  }, [load, apply]);

  useEffect(() => {
    let cancelled = false;
    void load().then((r) => {
      if (!cancelled) apply(r);
    });
    return () => {
      cancelled = true;
    };
  }, [load, apply, reloadKey]);

  const set = (patch: Partial<OfferForm>) => setForm((f) => (f ? { ...f, ...patch } : f));

  const save = async () => {
    if (!form) return;
    setBusy(true);
    setErrors({});
    setMessage("");
    const payload = formToPayload(form);
    const res = form.id
      ? await api("PATCH", `/api/admin/growth/offers/${form.id}`, payload)
      : await api("POST", "/api/admin/growth/offers", payload);
    setBusy(false);
    if (res.status === 200 || res.status === 201) {
      setForm(null);
      setMessage(form.id ? "Offer updated." : "Offer created (DRAFT until you activate it).");
      onSaved();
      refresh();
    } else {
      setErrors(res.json?.fieldErrors ?? {});
      setMessage(res.json?.error ?? `Request failed (${res.status})`);
    }
  };

  const quickStatus = async (offer: OfferRow, status: string) => {
    const res = await api("PATCH", `/api/admin/growth/offers/${offer.id}`, { status });
    if (res.status !== 200) setMessage(res.json?.error ?? `Failed (${res.status})`);
    refresh();
  };

  const remove = async (offer: OfferRow) => {
    if (!confirm(`Delete offer "${offer.slug}"? Offers with recorded events must be archived instead.`)) return;
    const res = await api("DELETE", `/api/admin/growth/offers/${offer.id}`);
    if (res.status !== 200) setMessage(res.json?.error ?? `Failed (${res.status})`);
    refresh();
  };

  const runPreview = async (offer: OfferRow) => {
    const placement = offer.placements[0] ?? "dashboard";
    const res = await api("POST", "/api/admin/growth/preview", {
      placement, offerId: offer.id, email: preview?.email || undefined, limit: 3,
    });
    setPreview({ placement, email: preview?.email ?? "", result: res.json });
  };

  const runPreviewEmail = async (email: string) => {
    if (!preview) return;
    const res = await api("POST", "/api/admin/growth/preview", {
      placement: preview.placement, email: email || undefined, limit: 3,
    });
    setPreview({ placement: preview.placement, email, result: res.json });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-white">Offers</h2>
        <button
          type="button"
          onClick={() => { setForm({ ...emptyOffer, placements: placements.length ? [placements[0].id] : ["dashboard"] }); setErrors({}); }}
          className="btn-grad inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white"
        >
          <Plus className="h-3.5 w-3.5" /> New offer
        </button>
      </div>

      {message ? <p className="rounded-lg border border-line bg-white/[0.03] px-3 py-2 text-xs text-slate-300">{message}</p> : null}

      {form ? (
        <div className="rounded-2xl border border-indigo-500/30 bg-white/[0.02] p-5">
          <h3 className="mb-4 text-sm font-bold text-white">{form.id ? `Edit offer — ${form.slug}` : "New offer"}</h3>
          <ErrorList errors={errors} />
          <div className="grid gap-3 md:grid-cols-3">
            <Field label="Slug (unique)"><input className={inputCls} value={form.slug} onChange={(e) => set({ slug: e.target.value })} disabled={Boolean(form.id)} /></Field>
            <Field label="Type">
              <select className={inputCls} value={form.type} onChange={(e) => set({ type: e.target.value })}>
                {OFFER_TYPES.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select className={inputCls} value={form.status} onChange={(e) => set({ status: e.target.value })}>
                {OFFER_STATUSES.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </Field>
            <Field label="Title (EN)"><input className={inputCls} value={form.titleEn} onChange={(e) => set({ titleEn: e.target.value })} /></Field>
            <Field label="Title (FA)"><input className={inputCls} value={form.titleFa} onChange={(e) => set({ titleFa: e.target.value })} dir="rtl" /></Field>
            <Field label="Icon (sparkles | globe | zap | gift | rocket | shield | credit-card | trending | package | bell)">
              <input className={inputCls} value={form.icon} onChange={(e) => set({ icon: e.target.value })} />
            </Field>
            <Field label="Description (EN)"><input className={inputCls} value={form.descEn} onChange={(e) => set({ descEn: e.target.value })} /></Field>
            <Field label="Description (FA)"><input className={inputCls} value={form.descFa} onChange={(e) => set({ descFa: e.target.value })} dir="rtl" /></Field>
            <Field label="Internal note (never shown to customers)"><input className={inputCls} value={form.internalNote} onChange={(e) => set({ internalNote: e.target.value })} /></Field>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-4">
            <Field label="Product kind">
              <select className={inputCls} value={form.productKind} onChange={(e) => set({ productKind: e.target.value })}>
                {PRODUCT_KINDS.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </Field>
            <Field label="Catalog SKU (productKind=catalog)"><input className={inputCls} value={form.productSku} onChange={(e) => set({ productSku: e.target.value })} placeholder="ai-credit.small" /></Field>
            <Field label="Product ref (plan slug / domain hint)"><input className={inputCls} value={form.productRef} onChange={(e) => set({ productRef: e.target.value })} placeholder="pro" /></Field>
            <Field label="Conversion goal">
              <select className={inputCls} value={form.conversionGoal} onChange={(e) => set({ conversionGoal: e.target.value })}>
                <option value="">—</option>
                {CONVERSION_GOALS.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </Field>
          </div>
          <div className="mt-3 flex flex-wrap gap-6 text-xs text-slate-300">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={form.repurchasable} onChange={(e) => set({ repurchasable: e.target.checked })} />
              Repurchasable (offer even when already owned)
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={form.essential} onChange={(e) => set({ essential: e.target.checked })} />
              Essential (bypasses marketing consent + global cap — RENEWAL_REMINDER only, reason required, audited)
            </label>
          </div>
          {form.essential ? (
            <div className="mt-2">
              <Field label="Essential justification (audited, required)">
                <textarea
                  className={inputCls}
                  rows={2}
                  value={form.essentialReason}
                  onChange={(e) => set({ essentialReason: e.target.value })}
                  placeholder="Why must this notice bypass marketing consent? e.g. domain expiry warning"
                />
              </Field>
            </div>
          ) : null}

          <div className="mt-4">
            <p className={labelCls}>Placements (at least one)</p>
            <div className="flex flex-wrap gap-3 text-xs text-slate-300">
              {placements.map((p) => (
                <label key={p.id} className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.placements.includes(p.id)}
                    onChange={(e) =>
                      set({
                        placements: e.target.checked
                          ? [...form.placements, p.id]
                          : form.placements.filter((x) => x !== p.id),
                      })
                    }
                  />
                  {p.id} <span className="text-slate-600">P{p.phase}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-4">
            <Field label="Priority (-1000…1000)"><input type="number" className={inputCls} value={form.priority} onChange={(e) => set({ priority: Number(e.target.value) })} /></Field>
            <Field label="Start at (optional)"><input type="datetime-local" className={inputCls} value={form.startAt} onChange={(e) => set({ startAt: e.target.value })} /></Field>
            <Field label="End at (optional)"><input type="datetime-local" className={inputCls} value={form.endAt} onChange={(e) => set({ endAt: e.target.value })} /></Field>
            <Field label="Max impressions / customer (lifetime)"><input type="number" className={inputCls} value={form.maxImpressions} onChange={(e) => set({ maxImpressions: e.target.value })} placeholder="—" /></Field>
            <Field label="Frequency — per day"><input type="number" className={inputCls} value={form.perDay} onChange={(e) => set({ perDay: e.target.value })} placeholder="default" /></Field>
            <Field label="Frequency — per week"><input type="number" className={inputCls} value={form.perWeek} onChange={(e) => set({ perWeek: e.target.value })} placeholder="default" /></Field>
            <Field label="Frequency — cooldown hours"><input type="number" className={inputCls} value={form.cooldownHours} onChange={(e) => set({ cooldownHours: e.target.value })} placeholder="default" /></Field>
            <Field label="Frequency — dismiss days"><input type="number" className={inputCls} value={form.dismissDays} onChange={(e) => set({ dismissDays: e.target.value })} placeholder="default" /></Field>
            <Field label="CTA label (EN)"><input className={inputCls} value={form.ctaEn} onChange={(e) => set({ ctaEn: e.target.value })} /></Field>
            <Field label="CTA label (FA)"><input className={inputCls} value={form.ctaFa} onChange={(e) => set({ ctaFa: e.target.value })} dir="rtl" /></Field>
            <Field label="CTA href (internal /path or absolute URL)"><input className={inputCls} value={form.ctaHref} onChange={(e) => set({ ctaHref: e.target.value })} placeholder="/dashboard/billing/checkout/pro" /></Field>
            <Field label="Campaign">
              <select className={inputCls} value={form.campaignId} onChange={(e) => set({ campaignId: e.target.value })}>
                <option value="">— none —</option>
                {campaigns.map((c) => <option key={c.id} value={c.id}>{c.slug} ({c.status})</option>)}
              </select>
            </Field>
          </div>

          <div className="mt-4">
            <p className={labelCls}>Audience — segments (any match)</p>
            <div className="flex flex-wrap gap-3 text-xs text-slate-300">
              {segments.map((s) => (
                <label key={s.id} className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.audienceSegments.includes(s.slug)}
                    onChange={(e) =>
                      set({
                        audienceSegments: e.target.checked
                          ? [...form.audienceSegments, s.slug]
                          : form.audienceSegments.filter((x) => x !== s.slug),
                      })
                    }
                  />
                  {s.slug} {s.isSystem ? <span className="text-slate-600">system</span> : null}
                </label>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <Field label="Audience rules JSON (RuleNode — optional, OR with segments)">
              <textarea className={cn(inputCls, "min-h-24 font-mono text-xs")} value={form.audienceRules} onChange={(e) => set({ audienceRules: e.target.value })} />
            </Field>
            <Field label="Exclusion rules JSON (deny always wins)">
              <textarea className={cn(inputCls, "min-h-24 font-mono text-xs")} value={form.exclusionRules} onChange={(e) => set({ exclusionRules: e.target.value })} />
            </Field>
            <Field label="Discount JSON (phase 2 — validated shape only, never applied)">
              <textarea className={cn(inputCls, "min-h-16 font-mono text-xs")} value={form.discountJson} onChange={(e) => set({ discountJson: e.target.value })} placeholder='{"kind":"percent","value":10}' />
            </Field>
          </div>

          <div className="mt-4 flex gap-2">
            <button type="button" onClick={save} disabled={busy} className="btn-grad inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Save offer
            </button>
            <button type="button" onClick={() => setForm(null)} className="rounded-lg border border-line px-4 py-2 text-xs text-slate-300 hover:text-white">
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {preview?.result ? (
        <div className="rounded-2xl border border-line bg-white/[0.02] p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Preview — {preview.placement} (dry-run, no events written)</h3>
            <button type="button" className="text-xs text-slate-400 hover:text-white" onClick={() => setPreview(null)}>Close</button>
          </div>
          <div className="mb-2 flex items-center gap-2 text-xs text-slate-400">
            <span>Preview as customer email:</span>
            <input
              className="w-64 rounded-lg border border-line bg-white/[0.04] px-2 py-1 text-xs text-white"
              value={preview.email}
              placeholder="(admin's own profile)"
              onChange={(e) => runPreviewEmail(e.target.value)}
            />
          </div>
          <pre className="max-h-64 overflow-auto rounded-lg bg-black/40 p-3 text-[11px] text-slate-300">
            {JSON.stringify({ offers: preview.result.offers, dropped: preview.result.dropped, profile: preview.result.profileSummary }, null, 2)}
          </pre>
        </div>
      ) : null}

      {offers === null ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : offers.length === 0 ? (
        <p className="text-sm text-slate-500">No offers yet — create one.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[860px]">
            <thead>
              <tr>
                <th className={thCls}>Slug</th>
                <th className={thCls}>Type</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Placements</th>
                <th className={thCls}>Prio</th>
                <th className={thCls}>Flags</th>
                <th className={thCls}>Served / Impr / CTR</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {offers.map((o) => {
                const ctr = o.metrics.impression ? o.metrics.click / o.metrics.impression : null;
                return (
                  <tr key={o.id}>
                    <td className={cn(tdCls, "font-mono text-xs text-white")}>{o.slug}</td>
                    <td className={tdCls}>{o.type}</td>
                    <td className={tdCls}>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                          o.status === "ACTIVE" ? "bg-emerald-500/15 text-emerald-300"
                            : o.status === "PAUSED" ? "bg-amber-500/15 text-amber-300"
                            : o.status === "ARCHIVED" ? "bg-slate-500/15 text-slate-400"
                            : "bg-white/[0.06] text-slate-300"
                        )}
                      >
                        {o.status}
                      </span>
                    </td>
                    <td className={cn(tdCls, "text-xs")}>{o.placements.join(", ")}</td>
                    <td className={tdCls}>{o.priority}</td>
                    <td className={cn(tdCls, "text-xs")}>
                      {o.essential ? "essential " : ""}
                      {o.repurchasable ? "repurch " : ""}
                      {o.campaignSlug ? `camp:${o.campaignSlug}` : ""}
                      {o.ruleValid === false ? (
                        <span className="ml-1 rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-300" title={o.ruleError ?? "invalid rule JSON"}>
                          rule-error
                        </span>
                      ) : null}
                    </td>
                    <td className={cn(tdCls, "text-xs")}>
                      {o.metrics.served ?? 0} / {o.metrics.impression ?? 0} / {ctr === null ? "—" : `${Math.round(ctr * 100)}%`}
                    </td>
                    <td className={tdCls}>
                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        <button type="button" className="text-indigo-300 hover:text-indigo-200" onClick={() => { setForm(offerToForm(o, segments)); setErrors({}); }}>Edit</button>
                        {o.status === "ACTIVE" ? (
                          <button type="button" className="text-amber-300 hover:text-amber-200" onClick={() => quickStatus(o, "PAUSED")}>Pause</button>
                        ) : o.status !== "ARCHIVED" ? (
                          <button type="button" className="text-emerald-300 hover:text-emerald-200" onClick={() => quickStatus(o, "ACTIVE")}>Activate</button>
                        ) : null}
                        {o.status !== "ARCHIVED" ? (
                          <button type="button" className="text-slate-400 hover:text-white" onClick={() => quickStatus(o, "ARCHIVED")}>Archive</button>
                        ) : null}
                        <button type="button" className="text-slate-400 hover:text-white" onClick={() => runPreview(o)}>Preview</button>
                        {!(o.metrics.served ?? 0) && !(o.metrics.impression ?? 0) ? (
                          <button type="button" className="text-red-300 hover:text-red-200" onClick={() => remove(o)}>Delete</button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── segments ────────────────────────────────────────────────────────────────

function SegmentsTab({ reloadKey, onSaved }: { reloadKey: number; onSaved: () => void }) {
  // segments === null → first load in flight
  const [segments, setSegments] = useState<SegmentRow[] | null>(null);
  const [editing, setEditing] = useState<SegmentRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({ slug: "", nameEn: "", nameFa: "", descriptionEn: "", descriptionFa: "", definitionJson: "", active: true });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    return api("GET", "/api/admin/growth/segments");
  }, []);

  const apply = useCallback((r: ApiResult) => {
    if (r.status === 200) setSegments(r.json.segments ?? []);
  }, []);

  const refresh = useCallback(() => {
    void load().then((r) => apply(r));
  }, [load, apply]);

  useEffect(() => {
    let cancelled = false;
    void load().then((r) => {
      if (!cancelled) apply(r);
    });
    return () => {
      cancelled = true;
    };
  }, [load, apply, reloadKey]);

  const save = async () => {
    setErrors({});
    let definition: unknown;
    try {
      definition = JSON.parse(draft.definitionJson);
    } catch {
      setErrors({ definitionJson: "invalid JSON" });
      return;
    }
    const payload = {
      slug: draft.slug.trim(), nameEn: draft.nameEn.trim(), nameFa: draft.nameFa.trim(),
      descriptionEn: draft.descriptionEn.trim() || null,
      descriptionFa: draft.descriptionFa.trim() || null,
      active: draft.active, definitionJson: definition,
    };
    const res = creating
      ? await api("POST", "/api/admin/growth/segments", payload)
      : await api("PATCH", `/api/admin/growth/segments/${editing!.id}`, payload);
    if (res.status === 200 || res.status === 201) {
      setCreating(false);
      setEditing(null);
      setMessage("Segment saved.");
      onSaved();
      refresh();
    } else {
      setErrors(res.json?.fieldErrors ?? {});
      setMessage(res.json?.error ?? `Failed (${res.status})`);
    }
  };

  const toggleActive = async (s: SegmentRow) => {
    await api("PATCH", `/api/admin/growth/segments/${s.id}`, { active: !s.active });
    refresh();
  };

  const remove = async (s: SegmentRow) => {
    if (!confirm(`Delete segment "${s.slug}"?`)) return;
    const res = await api("DELETE", `/api/admin/growth/segments/${s.id}`);
    if (res.status !== 200) setMessage(res.json?.error ?? `Failed (${res.status})`);
    refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-white">Audiences &amp; segments</h2>
        <button
          type="button"
          onClick={() => {
            setCreating(true);
            setEditing(null);
            setDraft({ slug: "", nameEn: "", nameFa: "", descriptionEn: "", descriptionFa: "", definitionJson: '{ "cond": { "field": "plan.isFree", "op": "eq", "value": true } }', active: true });
            setErrors({});
          }}
          className="btn-grad inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white"
        >
          <Plus className="h-3.5 w-3.5" /> New segment
        </button>
      </div>

      {message ? <p className="text-xs text-slate-400">{message}</p> : null}

      {creating || editing ? (
        <div className="rounded-2xl border border-indigo-500/30 bg-white/[0.02] p-5">
          <ErrorList errors={errors} />
          <div className="grid gap-3 md:grid-cols-3">
            <Field label="Slug"><input className={inputCls} value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} disabled={!creating || Boolean(editing?.isSystem)} /></Field>
            <Field label="Name (EN)"><input className={inputCls} value={draft.nameEn} onChange={(e) => setDraft({ ...draft, nameEn: e.target.value })} /></Field>
            <Field label="Name (FA)"><input className={inputCls} value={draft.nameFa} onChange={(e) => setDraft({ ...draft, nameFa: e.target.value })} dir="rtl" /></Field>
            <Field label="Description (EN)"><input className={inputCls} value={draft.descriptionEn} onChange={(e) => setDraft({ ...draft, descriptionEn: e.target.value })} /></Field>
            <Field label="Description (FA)"><input className={inputCls} value={draft.descriptionFa} onChange={(e) => setDraft({ ...draft, descriptionFa: e.target.value })} dir="rtl" /></Field>
            <label className="inline-flex items-end gap-2 text-xs text-slate-300">
              <input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} /> Active
            </label>
          </div>
          <div className="mt-3">
            <Field label="Definition JSON (RuleNode over the customer profile)">
              <textarea
                className={cn(inputCls, "min-h-28 font-mono text-xs")}
                value={draft.definitionJson}
                onChange={(e) => setDraft({ ...draft, definitionJson: e.target.value })}
                disabled={Boolean(editing?.isSystem)}
              />
            </Field>
            {editing?.isSystem ? <p className="mt-1 text-[11px] text-amber-300/80">System segment — definition and slug are frozen (names/description/active remain editable).</p> : null}
          </div>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={save} className="btn-grad rounded-lg px-4 py-2 text-xs font-semibold text-white">Save segment</button>
            <button type="button" className="rounded-lg border border-line px-4 py-2 text-xs text-slate-300" onClick={() => { setCreating(false); setEditing(null); }}>Cancel</button>
          </div>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr><th className={thCls}>Slug</th><th className={thCls}>Name</th><th className={thCls}>System</th><th className={thCls}>Active</th><th className={thCls}>Actions</th></tr>
          </thead>
          <tbody>
            {(segments ?? []).map((s) => (
              <tr key={s.id}>
                <td className={cn(tdCls, "font-mono text-xs text-white")}>{s.slug}</td>
                <td className={tdCls}>{s.nameEn}</td>
                <td className={tdCls}>{s.isSystem ? "yes" : "—"}</td>
                <td className={tdCls}>{s.active ? "yes" : "no"}</td>
                <td className={tdCls}>
                  <div className="flex gap-1.5 text-[11px]">
                    <button
                      type="button"
                      className="text-indigo-300 hover:text-indigo-200"
                      onClick={() => {
                        setEditing(s);
                        setCreating(false);
                        setErrors({});
                        setDraft({
                          slug: s.slug, nameEn: s.nameEn, nameFa: s.nameFa,
                          descriptionEn: s.descriptionEn ?? "", descriptionFa: s.descriptionFa ?? "",
                          definitionJson: JSON.stringify(s.definitionJson, null, 2), active: s.active,
                        });
                      }}
                    >
                      Edit
                    </button>
                    <button type="button" className="text-amber-300 hover:text-amber-200" onClick={() => toggleActive(s)}>{s.active ? "Disable" : "Enable"}</button>
                    {!s.isSystem ? <button type="button" className="text-red-300 hover:text-red-200" onClick={() => remove(s)}>Delete</button> : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── campaigns ───────────────────────────────────────────────────────────────

function CampaignsTab({ reloadKey, onSaved }: { reloadKey: number; onSaved: () => void }) {
  // campaigns === null → first load in flight
  const [campaigns, setCampaigns] = useState<CampaignRow[] | null>(null);
  const [offers, setOffers] = useState<OfferRow[]>([]);
  const [editing, setEditing] = useState<CampaignRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({
    slug: "", name: "", description: "", status: "DRAFT", conversionGoal: "",
    startAt: "", endAt: "", perDay: "", perWeek: "", cooldownHours: "", dismissDays: "",
    offerIds: [] as string[],
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const [c, o] = await Promise.all([api("GET", "/api/admin/growth/campaigns"), api("GET", "/api/admin/growth/offers")]);
    return { c, o };
  }, []);

  const apply = useCallback((r: { c: ApiResult; o: ApiResult }) => {
    if (r.c.status === 200) setCampaigns(r.c.json.campaigns ?? []);
    if (r.o.status === 200) setOffers(r.o.json.offers ?? []);
  }, []);

  const refresh = useCallback(() => {
    void load().then((r) => apply(r));
  }, [load, apply]);

  useEffect(() => {
    let cancelled = false;
    void load().then((r) => {
      if (!cancelled) apply(r);
    });
    return () => {
      cancelled = true;
    };
  }, [load, apply, reloadKey]);

  const openEditor = (c: CampaignRow | null) => {
    setErrors({});
    if (c) {
      setEditing(c);
      setCreating(false);
      const freq = c.frequencyJson ?? {};
      const num = (v: unknown) => (typeof v === "number" ? String(v) : "");
      setDraft({
        slug: c.slug, name: c.name, description: c.description ?? "", status: c.status,
        conversionGoal: c.conversionGoal ?? "",
        startAt: c.startAt ? c.startAt.slice(0, 16) : "",
        endAt: c.endAt ? c.endAt.slice(0, 16) : "",
        perDay: num(freq.perDay), perWeek: num(freq.perWeek),
        cooldownHours: num(freq.cooldownHours), dismissDays: num(freq.dismissDays),
        offerIds: offers.filter((o) => o.campaignId === c.id).map((o) => o.id),
      });
    } else {
      setEditing(null);
      setCreating(true);
      setDraft({ slug: "", name: "", description: "", status: "DRAFT", conversionGoal: "", startAt: "", endAt: "", perDay: "", perWeek: "", cooldownHours: "", dismissDays: "", offerIds: [] });
    }
  };

  const save = async () => {
    setErrors({});
    const freq: Record<string, number> = {};
    for (const [k, v] of [["perDay", draft.perDay], ["perWeek", draft.perWeek], ["cooldownHours", draft.cooldownHours], ["dismissDays", draft.dismissDays]] as const) {
      const n = Number(v);
      if (v !== "" && Number.isFinite(n) && n > 0) freq[k] = n;
    }
    const payload: Record<string, unknown> = {
      slug: draft.slug.trim(), name: draft.name.trim(),
      description: draft.description.trim() || null,
      status: draft.status, conversionGoal: draft.conversionGoal || null,
      startAt: draft.startAt ? new Date(draft.startAt).toISOString() : null,
      endAt: draft.endAt ? new Date(draft.endAt).toISOString() : null,
      frequencyJson: Object.keys(freq).length ? freq : null,
      offerIds: draft.offerIds,
    };
    const res = creating
      ? await api("POST", "/api/admin/growth/campaigns", payload)
      : await api("PATCH", `/api/admin/growth/campaigns/${editing!.id}`, payload);
    if (res.status === 200 || res.status === 201) {
      setCreating(false);
      setEditing(null);
      setMessage("Campaign saved.");
      onSaved();
      refresh();
    } else {
      setErrors(res.json?.fieldErrors ?? {});
      setMessage(res.json?.error ?? `Failed (${res.status})`);
    }
  };

  const setStatus = async (c: CampaignRow, status: string) => {
    const res = await api("PATCH", `/api/admin/growth/campaigns/${c.id}`, { status });
    if (res.status !== 200) setMessage(res.json?.error ?? `Failed (${res.status})`);
    refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-white">Campaigns</h2>
        <button type="button" onClick={() => openEditor(null)} className="btn-grad inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white">
          <Plus className="h-3.5 w-3.5" /> New campaign
        </button>
      </div>

      {message ? <p className="text-xs text-slate-400">{message}</p> : null}
      {errors && Object.keys(errors).length ? <ErrorList errors={errors} /> : null}

      {creating || editing ? (
        <div className="rounded-2xl border border-indigo-500/30 bg-white/[0.02] p-5">
          <div className="grid gap-3 md:grid-cols-3">
            <Field label="Slug"><input className={inputCls} value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} disabled={!creating} /></Field>
            <Field label="Name"><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
            <Field label="Status">
              <select className={inputCls} value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })}>
                {CAMPAIGN_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Description / goal"><input className={inputCls} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></Field>
            <Field label="Conversion goal">
              <select className={inputCls} value={draft.conversionGoal} onChange={(e) => setDraft({ ...draft, conversionGoal: e.target.value })}>
                <option value="">—</option>
                {CONVERSION_GOALS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </Field>
            <div />
            <Field label="Start at"><input type="datetime-local" className={inputCls} value={draft.startAt} onChange={(e) => setDraft({ ...draft, startAt: e.target.value })} /></Field>
            <Field label="End at"><input type="datetime-local" className={inputCls} value={draft.endAt} onChange={(e) => setDraft({ ...draft, endAt: e.target.value })} /></Field>
            <div />
            <Field label="Cap — per day"><input type="number" className={inputCls} value={draft.perDay} onChange={(e) => setDraft({ ...draft, perDay: e.target.value })} placeholder="override member offers" /></Field>
            <Field label="Cap — per week"><input type="number" className={inputCls} value={draft.perWeek} onChange={(e) => setDraft({ ...draft, perWeek: e.target.value })} /></Field>
            <Field label="Cap — cooldown hours"><input type="number" className={inputCls} value={draft.cooldownHours} onChange={(e) => setDraft({ ...draft, cooldownHours: e.target.value })} /></Field>
          </div>
          <div className="mt-4">
            <p className={labelCls}>Member offers</p>
            <div className="flex flex-wrap gap-3 text-xs text-slate-300">
              {offers.map((o) => (
                <label key={o.id} className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={draft.offerIds.includes(o.id)}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        offerIds: e.target.checked ? [...draft.offerIds, o.id] : draft.offerIds.filter((x) => x !== o.id),
                      })
                    }
                  />
                  {o.slug}
                </label>
              ))}
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={save} className="btn-grad rounded-lg px-4 py-2 text-xs font-semibold text-white">Save campaign</button>
            <button type="button" className="rounded-lg border border-line px-4 py-2 text-xs text-slate-300" onClick={() => { setCreating(false); setEditing(null); }}>Cancel</button>
          </div>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr><th className={thCls}>Slug</th><th className={thCls}>Name</th><th className={thCls}>Status</th><th className={thCls}>Offers</th><th className={thCls}>Window</th><th className={thCls}>Actions</th></tr>
          </thead>
          <tbody>
            {(campaigns ?? []).map((c) => (
              <tr key={c.id}>
                <td className={cn(tdCls, "font-mono text-xs text-white")}>{c.slug}</td>
                <td className={tdCls}>{c.name}</td>
                <td className={tdCls}>{c.status}</td>
                <td className={tdCls}>{c.offerCount ?? 0}</td>
                <td className={cn(tdCls, "text-xs")}>{c.startAt?.slice(0, 10) ?? "—"} → {c.endAt?.slice(0, 10) ?? "—"}</td>
                <td className={tdCls}>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <button type="button" className="text-indigo-300 hover:text-indigo-200" onClick={() => openEditor(c)}>Edit</button>
                    {c.status === "ACTIVE" ? <button type="button" className="text-amber-300 hover:text-amber-200" onClick={() => setStatus(c, "PAUSED")}>Pause</button> : null}
                    {c.status === "PAUSED" || c.status === "SCHEDULED" || c.status === "DRAFT" ? (
                      <button type="button" className="text-emerald-300 hover:text-emerald-200" onClick={() => setStatus(c, "ACTIVE")}>Activate</button>
                    ) : null}
                    {c.status === "ACTIVE" || c.status === "PAUSED" ? (
                      <button type="button" className="text-slate-400 hover:text-white" onClick={() => setStatus(c, "COMPLETED")}>Complete</button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── analytics ───────────────────────────────────────────────────────────────

function AnalyticsTab({ reloadKey }: { reloadKey: number }) {
  const [groupBy, setGroupBy] = useState("offer");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<AnalyticsData | null>(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams({ groupBy });
    if (from) params.set("from", new Date(from).toISOString());
    if (to) params.set("to", new Date(to).toISOString());
    return api("GET", `/api/admin/growth/analytics?${params.toString()}`);
  }, [groupBy, from, to]);

  const apply = useCallback((r: ApiResult) => {
    if (r.status === 200) setData(r.json);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void load().then((r) => {
      if (!cancelled) apply(r);
    });
    return () => {
      cancelled = true;
    };
  }, [load, apply, reloadKey]);

  const fmtRate = (v: string | number | null) => (typeof v === "number" ? `${Math.round(v * 100)}%` : "—");

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-bold text-white">Analytics</h2>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Group by">
          <select className={cn(inputCls, "w-40")} value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
            <option value="offer">Offer</option>
            <option value="campaign">Campaign</option>
            <option value="placement">Placement</option>
            <option value="segment">Segment</option>
          </select>
        </Field>
        <Field label="From"><input type="datetime-local" className={cn(inputCls, "w-56")} value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="To"><input type="datetime-local" className={cn(inputCls, "w-56")} value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        <button type="button" onClick={() => void load().then((r) => apply(r))} className="btn-grad rounded-lg px-4 py-2 text-xs font-semibold text-white">Apply</button>
      </div>

      {data ? (
        <>
          <div className="grid gap-3 text-xs text-slate-300 sm:grid-cols-7">
            <p>Eligible: <b className="text-white">{data.totals.eligible}</b></p>
            <p>Served: <b className="text-white">{data.totals.served}</b></p>
            <p>Impressions: <b className="text-white">{data.totals.impressions}</b></p>
            <p>Unique reach: <b className="text-white">{data.totals.uniqueReach}</b></p>
            <p>Clicks: <b className="text-white">{data.totals.clicks}</b> ({fmtRate(data.totals.ctr as number | null)})</p>
            <p>Dismissed: <b className="text-white">{data.totals.dismissed}</b></p>
            <p>Revenue: <b className="text-white">{String(data.totals.revenueMinor)}</b></p>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="w-full min-w-[760px]">
              <thead>
                <tr>
                  <th className={thCls}>Key</th><th className={thCls}>Eligible</th><th className={thCls}>Served</th>
                  <th className={thCls}>Impr.</th><th className={thCls}>Unique</th><th className={thCls}>Clicks</th>
                  <th className={thCls}>CTR</th><th className={thCls}>Dismissed</th><th className={thCls}>Conv.</th><th className={thCls}>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={String(r.key)}>
                    <td className={cn(tdCls, "font-mono text-xs text-white")}>{String(r.label ?? r.key)}</td>
                    <td className={tdCls}>{r.eligible}</td>
                    <td className={tdCls}>{r.served}</td>
                    <td className={tdCls}>{r.impressions}</td>
                    <td className={tdCls}>{r.uniqueReach}</td>
                    <td className={tdCls}>{r.clicks}</td>
                    <td className={tdCls}>{fmtRate(r.ctr)}</td>
                    <td className={tdCls}>{r.dismissed}</td>
                    <td className={tdCls}>{r.conversions}</td>
                    <td className={tdCls}>{String(r.revenueMinor)}</td>
                  </tr>
                ))}
                {data.rows.length === 0 ? (
                  <tr><td className={tdCls} colSpan={10}>No events in the selected window.</td></tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="text-sm text-slate-400">Loading…</p>
      )}
    </div>
  );
}

// ─── placements + settings ───────────────────────────────────────────────────

function PlacementsTab({ placements }: { placements: PlacementInfo[] }) {
  return (
    <div className="space-y-4">
      <h2 className="text-sm font-bold text-white">Placements</h2>
      <div className="overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[560px]">
          <thead><tr><th className={thCls}>Id</th><th className={thCls}>Label</th><th className={thCls}>Phase</th><th className={thCls}>Usage</th></tr></thead>
          <tbody>
            {placements.map((p) => (
              <tr key={p.id}>
                <td className={cn(tdCls, "font-mono text-xs text-white")}>{p.id}</td>
                <td className={tdCls}>{p.label}</td>
                <td className={tdCls}>P{p.phase}</td>
                <td className={cn(tdCls, "text-xs text-slate-500")}>{p.hint}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">
        Phase 1 placements are operational (dashboard, domain, billing, checkout). Notifications arrive in
        phase 2, wizard in phase 3 — the API already accepts them; nothing renders until offers target them.
      </p>
    </div>
  );
}

function SettingsTab() {
  return (
    <div className={cn(cardCls, "space-y-3 text-sm text-slate-300")}>
      <h2 className="text-sm font-bold text-white">Engine settings (defaults)</h2>
      <ul className="space-y-1.5 text-xs">
        <li>Global daily cap — max <b>12</b> distinct marketing offers per customer per day (essential offers exempt).</li>
        <li>Per-page limit — default <b>3</b>, API max <b>8</b>.</li>
        <li>Default marketing frequency — 3/day, 10/week, 6h cooldown, 7-day dismiss suppression.</li>
        <li>Default essential frequency (renewal reminders) — 2/day, 14/week, 20h cooldown, 3-day dismiss.</li>
        <li>Impression counting — a card counts when ≥50% visible for ≥800ms; double posts are deduplicated server-side.</li>
        <li>Marketing consent — offers respect the customer opt-out flag; essential product notices do not.</li>
        <li>Attribution window — a clicked offer stays claimable for <b>72h</b> (Setting.growthAttributionWindowHours); conversion finalizes only on a fully paid order; full refunds revert it. Recovery: <code>POST /api/admin/growth/attributions/reclaim</code>.</li>
        <li>Discounts — the promotion engine (Promotions tab) applies codes at order time server-side; amounts snapshot on the Finance order/invoice. One discount per order.</li>
      </ul>
      <p className="text-xs text-slate-500">
        Every admin mutation here lands in the Growth audit trail (actor, action, target).
      </p>
    </div>
  );
}

// ─── promotions (0.18.0) ─────────────────────────────────────────────────────

const PROMO_STATUSES = ["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"];

type PromotionRow = {
  id: string; slug: string; nameEn: string; nameFa: string; status: string;
  offerId: string | null; discountType: string; percentBps: number | null;
  amountMinor: string | null; currency: string | null; minOrderSubtotalMinor: string | null;
  appliesTo: string; productSkus: string[]; category: string | null;
  customerScope: string; customerUserIds: string[]; segmentSlug: string | null;
  startsAt: string | null; endsAt: string | null;
  maxRedemptions: number | null; maxRedemptionsPerCustomer: number | null;
  codeMode: string; code: string | null; combinable: boolean;
  redemptions: number;
};

type PromotionForm = {
  id?: string;
  slug: string; nameEn: string; nameFa: string; status: string;
  discountType: string; percentBps: string; amountMinor: string; currency: string;
  minOrderSubtotalMinor: string;
  appliesTo: string; productSkus: string; category: string;
  customerScope: string; customerUserIds: string; segmentSlug: string;
  startsAt: string; endsAt: string;
  maxRedemptions: string; maxRedemptionsPerCustomer: string;
  codeMode: string; code: string;
};

const emptyPromotion: PromotionForm = {
  slug: "", nameEn: "", nameFa: "", status: "DRAFT",
  discountType: "percent", percentBps: "", amountMinor: "", currency: "USD",
  minOrderSubtotalMinor: "",
  appliesTo: "all", productSkus: "", category: "",
  customerScope: "all", customerUserIds: "", segmentSlug: "",
  startsAt: "", endsAt: "",
  maxRedemptions: "", maxRedemptionsPerCustomer: "",
  codeMode: "public", code: "",
};

function promoToForm(p: PromotionRow): PromotionForm {
  return {
    id: p.id, slug: p.slug, nameEn: p.nameEn, nameFa: p.nameFa, status: p.status,
    discountType: p.discountType, percentBps: p.percentBps === null ? "" : String(p.percentBps),
    amountMinor: p.amountMinor ?? "", currency: p.currency ?? "USD",
    minOrderSubtotalMinor: p.minOrderSubtotalMinor ?? "",
    appliesTo: p.appliesTo, productSkus: p.productSkus.join(", "), category: p.category ?? "",
    customerScope: p.customerScope, customerUserIds: p.customerUserIds.join(", "), segmentSlug: p.segmentSlug ?? "",
    startsAt: p.startsAt ? p.startsAt.slice(0, 16) : "", endsAt: p.endsAt ? p.endsAt.slice(0, 16) : "",
    maxRedemptions: p.maxRedemptions === null ? "" : String(p.maxRedemptions),
    maxRedemptionsPerCustomer: p.maxRedemptionsPerCustomer === null ? "" : String(p.maxRedemptionsPerCustomer),
    codeMode: p.codeMode, code: p.code ?? "",
  };
}

function promoToPayload(f: PromotionForm): Record<string, unknown> {
  const optInt = (v: string) => (v.trim() === "" ? null : Number(v));
  const dateOrNull = (v: string) => (v.trim() === "" ? null : new Date(v).toISOString());
  return {
    slug: f.slug.trim(), nameEn: f.nameEn.trim(), nameFa: f.nameFa.trim(), status: f.status,
    discountType: f.discountType,
    percentBps: f.discountType === "percent" ? optInt(f.percentBps) : null,
    amountMinor: f.discountType === "fixed" && f.amountMinor.trim() !== "" ? f.amountMinor.trim() : null,
    currency: f.discountType === "fixed" ? f.currency.trim().toUpperCase() : null,
    minOrderSubtotalMinor: f.minOrderSubtotalMinor.trim() !== "" ? f.minOrderSubtotalMinor.trim() : null,
    appliesTo: f.appliesTo,
    productSkus: f.appliesTo === "products" ? f.productSkus.split(",").map((s) => s.trim()).filter(Boolean) : [],
    category: f.appliesTo === "category" ? f.category.trim() || null : null,
    customerScope: f.customerScope,
    customerUserIds: f.customerScope !== "all" ? f.customerUserIds.split(",").map((s) => s.trim()).filter(Boolean) : [],
    segmentSlug: f.customerScope === "segment" ? f.segmentSlug.trim() || null : null,
    startsAt: dateOrNull(f.startsAt), endsAt: dateOrNull(f.endsAt),
    maxRedemptions: optInt(f.maxRedemptions), maxRedemptionsPerCustomer: optInt(f.maxRedemptionsPerCustomer),
    codeMode: f.codeMode,
    code: f.code.trim() !== "" ? f.code.trim() : null,
  };
}

function PromotionsTab({ reloadKey, onSaved }: { reloadKey: number; onSaved: () => void }) {
  const [rows, setRows] = useState<PromotionRow[] | null>(null);
  const [form, setForm] = useState<PromotionForm | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    return api("GET", "/api/admin/growth/promotions");
  }, []);

  useEffect(() => {
    load().then((r) => setRows(r.status === 200 && Array.isArray(r.json?.promotions) ? r.json.promotions : []));
  }, [load, reloadKey]);

  const save = async () => {
    if (!form) return;
    setBusy(true); setErrors({}); setMessage("");
    const payload = promoToPayload(form);
    const res = form.id
      ? await api("PATCH", `/api/admin/growth/promotions/${form.id}`, payload)
      : await api("POST", "/api/admin/growth/promotions", payload);
    setBusy(false);
    if (res.status === 200 || res.status === 201) {
      setForm(null);
      setMessage(form.id ? "Promotion updated." : "Promotion created (DRAFT until you activate it).");
      onSaved();
      const fresh = await load();
      if (fresh.status === 200) setRows(fresh.json?.promotions ?? []);
    } else {
      if (res.json?.fieldErrors) setErrors(res.json.fieldErrors);
      else setMessage(res.json?.error ?? res.json?.code ?? "Save failed.");
    }
  };

  const quickStatus = async (p: PromotionRow, status: string) => {
    setBusy(true);
    const res = await api("PATCH", `/api/admin/growth/promotions/${p.id}`, { status });
    setBusy(false);
    if (res.status === 200) {
      const fresh = await load();
      if (fresh.status === 200) setRows(fresh.json?.promotions ?? []);
    } else {
      setMessage(res.json?.error ?? res.json?.code ?? "Status change failed.");
    }
  };

  const remove = async (p: PromotionRow) => {
    setBusy(true);
    const res = await api("DELETE", `/api/admin/growth/promotions/${p.id}`);
    setBusy(false);
    if (res.status === 200) {
      const fresh = await load();
      if (fresh.status === 200) setRows(fresh.json?.promotions ?? []);
      setMessage("Promotion deleted.");
    } else {
      setMessage(res.json?.error ?? res.json?.code ?? "Delete failed (promotions with redemptions are archived instead).");
    }
  };

  const f = form;
  const set = (patch: Partial<PromotionForm>) => setForm({ ...(f as PromotionForm), ...patch });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-white">Promotions</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Discount codes & eligibility. Money math and order/invoice snapshots stay in Finance — one discount per order, caps hold under concurrency.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {message ? <span className="text-xs text-slate-400">{message}</span> : null}
          <button type="button" className="btn-grad inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-semibold text-white" onClick={() => { setForm({ ...emptyPromotion }); setErrors({}); }}>
            <Plus className="h-3.5 w-3.5" /> New promotion
          </button>
        </div>
      </div>

      {f ? (
        <div className={cardCls}>
          <ErrorList errors={errors} />
          <div className="grid gap-3 md:grid-cols-4">
            <Field label="Slug"><input className={inputCls} value={f.slug} onChange={(e) => set({ slug: e.target.value })} placeholder="welcome-10" /></Field>
            <Field label="Name (EN)"><input className={inputCls} value={f.nameEn} onChange={(e) => set({ nameEn: e.target.value })} /></Field>
            <Field label="Name (FA)"><input className={inputCls} value={f.nameFa} onChange={(e) => set({ nameFa: e.target.value })} dir="rtl" /></Field>
            <Field label="Status">
              <select className={inputCls} value={f.status} onChange={(e) => set({ status: e.target.value })}>
                {PROMO_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Discount type">
              <select className={inputCls} value={f.discountType} onChange={(e) => set({ discountType: e.target.value })}>
                <option value="percent">percent</option>
                <option value="fixed">fixed amount</option>
              </select>
            </Field>
            {f.discountType === "percent" ? (
              <Field label="Percent (basis points — 1500 = 15%)"><input type="number" className={inputCls} value={f.percentBps} onChange={(e) => set({ percentBps: e.target.value })} placeholder="1500" /></Field>
            ) : (
              <>
                <Field label="Fixed amount (minor units)"><input type="number" className={inputCls} value={f.amountMinor} onChange={(e) => set({ amountMinor: e.target.value })} placeholder="500" /></Field>
                <Field label="Currency"><input className={inputCls} value={f.currency} onChange={(e) => set({ currency: e.target.value })} placeholder="USD" /></Field>
              </>
            )}
            <Field label="Min order subtotal (minor, optional)"><input type="number" className={inputCls} value={f.minOrderSubtotalMinor} onChange={(e) => set({ minOrderSubtotalMinor: e.target.value })} placeholder="—" /></Field>
            <Field label="Applies to">
              <select className={inputCls} value={f.appliesTo} onChange={(e) => set({ appliesTo: e.target.value })}>
                <option value="all">all products</option>
                <option value="products">specific SKUs</option>
                <option value="category">category</option>
              </select>
            </Field>
            {f.appliesTo === "products" ? <Field label="SKUs (comma-separated)"><input className={inputCls} value={f.productSkus} onChange={(e) => set({ productSkus: e.target.value })} placeholder="ai-credit.small, ssl.tls" /></Field> : null}
            {f.appliesTo === "category" ? <Field label="Category"><input className={inputCls} value={f.category} onChange={(e) => set({ category: e.target.value })} placeholder="ai-credit" /></Field> : null}
            <Field label="Customer scope">
              <select className={inputCls} value={f.customerScope} onChange={(e) => set({ customerScope: e.target.value })}>
                <option value="all">everyone</option>
                <option value="customers">user-id allow-list</option>
                <option value="segment">segment</option>
              </select>
            </Field>
            {f.customerScope === "customers" ? <Field label="User ids (comma-separated)"><input className={inputCls} value={f.customerUserIds} onChange={(e) => set({ customerUserIds: e.target.value })} /></Field> : null}
            {f.customerScope === "segment" ? <Field label="Segment slug"><input className={inputCls} value={f.segmentSlug} onChange={(e) => set({ segmentSlug: e.target.value })} placeholder="free-users" /></Field> : null}
            <Field label="Starts at (optional)"><input type="datetime-local" className={inputCls} value={f.startsAt} onChange={(e) => set({ startsAt: e.target.value })} /></Field>
            <Field label="Ends at (optional)"><input type="datetime-local" className={inputCls} value={f.endsAt} onChange={(e) => set({ endsAt: e.target.value })} /></Field>
            <Field label="Max total redemptions"><input type="number" className={inputCls} value={f.maxRedemptions} onChange={(e) => set({ maxRedemptions: e.target.value })} placeholder="unlimited" /></Field>
            <Field label="Max per customer"><input type="number" className={inputCls} value={f.maxRedemptionsPerCustomer} onChange={(e) => set({ maxRedemptionsPerCustomer: e.target.value })} placeholder="unlimited" /></Field>
            <Field label="Code mode">
              <select className={inputCls} value={f.codeMode} onChange={(e) => set({ codeMode: e.target.value })}>
                <option value="public">public code</option>
                <option value="single">dedicated (bound to the customer list)</option>
              </select>
            </Field>
            <Field label="Code (stored uppercase, unique)"><input className={inputCls} value={f.code} onChange={(e) => set({ code: e.target.value })} placeholder="WELCOME10" /></Field>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" disabled={busy} className="btn-grad inline-flex h-8 items-center rounded-lg px-4 text-xs font-semibold text-white disabled:opacity-50" onClick={() => void save()}>
              {busy ? "Saving…" : f.id ? "Save changes" : "Create promotion"}
            </button>
            <button type="button" className="text-xs text-slate-400 hover:text-white" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </div>
      ) : null}

      {rows === null ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-slate-500">No promotions yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[860px]">
            <thead>
              <tr>
                <th className={thCls}>Slug / Code</th>
                <th className={thCls}>Discount</th>
                <th className={thCls}>Scope</th>
                <th className={thCls}>Caps</th>
                <th className={thCls}>Redemptions</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className={cn(tdCls, "font-mono text-xs text-white")}>
                    {p.slug}
                    {p.code ? <span className="ml-1 rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-slate-300">{p.codeMode === "single" ? "single" : "code"}: {p.code}</span> : null}
                  </td>
                  <td className={cn(tdCls, "text-xs")}>
                    {p.discountType === "percent" ? `${(p.percentBps ?? 0) / 100}%` : `${p.amountMinor ?? "0"} ${p.currency ?? ""}`}
                    {p.minOrderSubtotalMinor ? <span className="text-slate-500"> · min {p.minOrderSubtotalMinor}</span> : null}
                  </td>
                  <td className={cn(tdCls, "text-xs")}>
                    {p.appliesTo === "all" ? "all products" : p.appliesTo === "products" ? (p.productSkus.join(", ") || "no SKUs") : `category ${p.category}`}
                    <span className="text-slate-500"> · {p.customerScope === "all" ? "everyone" : p.customerScope === "customers" ? `${p.customerUserIds.length} user(s)` : `segment ${p.segmentSlug}`}</span>
                  </td>
                  <td className={cn(tdCls, "text-xs")}>
                    {p.maxRedemptions === null ? "∞" : p.maxRedemptions} total · {p.maxRedemptionsPerCustomer === null ? "∞" : p.maxRedemptionsPerCustomer} / customer
                  </td>
                  <td className={tdCls}>{p.redemptions}</td>
                  <td className={tdCls}>
                    <span className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                      p.status === "ACTIVE" ? "bg-emerald-500/15 text-emerald-300"
                        : p.status === "PAUSED" ? "bg-amber-500/15 text-amber-300"
                        : p.status === "ARCHIVED" ? "bg-slate-500/15 text-slate-400"
                        : "bg-white/[0.06] text-slate-300"
                    )}>
                      {p.status}
                    </span>
                  </td>
                  <td className={tdCls}>
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      <button type="button" className="text-indigo-300 hover:text-indigo-200" onClick={() => { setForm(promoToForm(p)); setErrors({}); }}>Edit</button>
                      {p.status === "ACTIVE" ? (
                        <button type="button" className="text-amber-300 hover:text-amber-200" onClick={() => void quickStatus(p, "PAUSED")}>Pause</button>
                      ) : p.status !== "ARCHIVED" ? (
                        <button type="button" className="text-emerald-300 hover:text-emerald-200" onClick={() => void quickStatus(p, "ACTIVE")}>Activate</button>
                      ) : null}
                      {p.status !== "ARCHIVED" ? (
                        <button type="button" className="text-slate-400 hover:text-white" onClick={() => void quickStatus(p, "ARCHIVED")}>Archive</button>
                      ) : null}
                      {p.redemptions === 0 ? (
                        <button type="button" className="text-red-300 hover:text-red-200" onClick={() => void remove(p)}>Delete</button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── essential offers oversight (0.18.0) ─────────────────────────────────────

type EssentialData = {
  windowDays: number;
  totalServed7: number;
  offers: Array<{
    id: string; slug: string; type: string; status: string;
    essentialReason: string | null; priority: number;
    served7: number; sharePct: number;
  }>;
};

function EssentialTab({ reloadKey }: { reloadKey: number }) {
  const [data, setData] = useState<EssentialData | null>(null);

  useEffect(() => {
    api("GET", "/api/admin/growth/essential").then((r) => {
      if (r.status === 200) setData(r.json as EssentialData);
    });
  }, [reloadKey]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-sm font-semibold text-white">Essential offers</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Essential notices bypass marketing consent AND the global daily cap, so their footprint is controlled and audited:
          only RENEWAL_REMINDER offers may be essential, each carries a documented justification, and every flag change is
          written to the GrowthAudit trail. Disable unnecessary ones from the Offers tab.
        </p>
      </div>
      {data === null ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : data.offers.length === 0 ? (
        <p className="text-sm text-slate-500">No essential offers.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[760px]">
            <thead>
              <tr>
                <th className={thCls}>Slug</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Reason (documented)</th>
                <th className={thCls}>Served ({data.windowDays}d)</th>
                <th className={thCls}>Share of all serves</th>
              </tr>
            </thead>
            <tbody>
              {data.offers.map((o) => (
                <tr key={o.id}>
                  <td className={cn(tdCls, "font-mono text-xs text-white")}>{o.slug}</td>
                  <td className={tdCls}>
                    <span className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                      o.status === "ACTIVE" ? "bg-emerald-500/15 text-emerald-300" : "bg-white/[0.06] text-slate-300"
                    )}>{o.status}</span>
                  </td>
                  <td className={cn(tdCls, "max-w-[380px] text-xs text-slate-400")}>{o.essentialReason ?? <span className="text-amber-300">⚠ not documented yet (required on next edit)</span>}</td>
                  <td className={tdCls}>{o.served7}</td>
                  <td className={tdCls}>{o.sharePct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-line/60 px-3 py-2 text-[11px] text-slate-500">
            Total serves across ALL offers in the window: {data.totalServed7}
          </p>
        </div>
      )}
    </div>
  );
}
