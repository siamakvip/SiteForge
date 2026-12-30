"use client";

// Admin Domain management — 4 tabs: Domains fleet (filters + margins),
// Orders pipeline (pending/unknown/refund + controlled retry/refund/cancel),
// Settings (provider / markup / TTL / warnings), TLDs (policy table).
// Admin bodies are EN for now (consistent with the other admin pages).

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type AdminDomain = {
  id: string; name: string; status: string; provider: string;
  expiresAt: string | null; purchasePriceUsdCents: number | null;
  salePriceUsdCents: number | null; grossMarginUsdCents: number | null;
  owner: { email: string; name: string };
};

type AdminOrder = {
  id: string; action: string; status: string; name: string; periodYears: number;
  purchasePriceUsdCents: number; salePriceUsdCents: number; errorCode: string | null;
  errorMessage: string | null; createdAt: string; providerOrderId: string | null;
  owner: { email: string };
};

type Settings = {
  domainProvider: string | null; domainMarkupPct: number; domainSearchTtlSeconds: number;
  domainRenewalWarningDays: number; domainAutoRenewDefault: boolean;
};

type TldPolicy = { tld: string; supported: boolean; provider: string | null; minYears: number; maxYears: number; markupOverridePct: number | null };

const TABS = ["Domains", "Orders", "Settings", "TLDs"] as const;

export function AdminDomainsView() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Domains");
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  // data
  const [domains, setDomains] = useState<AdminDomain[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [providers, setProviders] = useState<string[]>([]);
  const [providerOk, setProviderOk] = useState<boolean | null>(null);
  const [tlds, setTlds] = useState<TldPolicy[]>([]);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const loadDomains = useCallback(async () => {
    const res = await fetch(`/api/admin/domains?q=${encodeURIComponent(q)}&status=${statusFilter}`);
    if (res.ok) setDomains((await res.json()).domains ?? []);
  }, [q, statusFilter]);

  const loadOrders = useCallback(async () => {
    const res = await fetch("/api/admin/domains/orders");
    if (res.ok) setOrders((await res.json()).orders ?? []);
  }, []);

  const loadSettings = useCallback(async () => {
    const res = await fetch("/api/admin/domain-settings");
    if (!res.ok) return;
    const json = await res.json();
    setSettings(json.settings);
    setProviders(json.registeredProviders ?? []);
    setProviderOk(json.providerOk ?? null);
    setTlds(json.tlds ?? []);
  }, []);

  useEffect(() => {
    void loadDomains();
    void loadOrders();
    void loadSettings();
  }, [loadDomains, loadOrders, loadSettings]);

  async function saveSettings(extra?: Record<string, unknown>) {
    if (!settings) return;
    setBusy("settings");
    setNote(null);
    try {
      const res = await fetch("/api/admin/domain-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...settings, ...extra }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.code ?? "error");
      setNote(`Saved.${json.refreshedTlds != null ? ` TLD catalog: ${json.refreshedTlds} TLDs.` : ""}`);
      await loadSettings();
    } catch (e) {
      setNote(e instanceof Error ? e.message : "error");
    } finally {
      setBusy(null);
    }
  }

  async function orderAction(id: string, action: "retry" | "refund" | "cancel") {
    setBusy(id);
    setNote(null);
    try {
      const res = await fetch(`/api/admin/domains/orders/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.code ?? "error");
      await loadOrders();
    } catch (e) {
      setNote(e instanceof Error ? e.message : "error");
    } finally {
      setBusy(null);
    }
  }

  async function syncDomain(id: string) {
    setBusy(id);
    try {
      await fetch(`/api/admin/domains/${id}/sync`, { method: "POST" });
      await loadDomains();
    } finally {
      setBusy(null);
    }
  }

  const money = (c: number | null) => (c === null ? "—" : `$${(c / 100).toFixed(2)}`);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-white">Domain management</h1>
        <div className="flex gap-1 rounded-full border border-line p-1">
          {TABS.map((x) => (
            <button key={x} type="button" onClick={() => setTab(x)}
              className={cn("rounded-full px-3.5 py-1.5 text-xs font-medium", tab === x ? "bg-accent/20 text-link" : "text-slate-400 hover:text-white")}>
              {x}
            </button>
          ))}
        </div>
      </div>

      {note ? <div className="rounded-xl border border-line bg-soft p-3 text-xs text-slate-300">{note}</div> : null}

      {tab === "Domains" ? (
        <div className="space-y-4">
          <div className="flex gap-2">
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="domain or customer email" className="max-w-xs" />
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-10 rounded-lg border border-line-strong bg-soft px-3 text-sm text-white">
              <option value="">All statuses</option>
              {["ACTIVE", "EXPIRING", "EXPIRED", "PENDING_REGISTRATION", "REGISTERING", "REGISTRATION_FAILED", "RENEWAL_PENDING", "TRANSFER_PENDING", "SUSPENDED", "REDEMPTION", "CANCELLED", "UNKNOWN"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <Button size="sm" variant="outline" onClick={loadDomains}>Filter</Button>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-soft text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3 text-start">Domain</th>
                  <th className="px-4 py-3 text-start">Status</th>
                  <th className="px-4 py-3 text-start">Customer</th>
                  <th className="px-4 py-3 text-start">Buy</th>
                  <th className="px-4 py-3 text-start">Sell</th>
                  <th className="px-4 py-3 text-start">Margin</th>
                  <th className="px-4 py-3 text-start">Expires</th>
                  <th className="px-4 py-3 text-start" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {domains.map((d) => (
                  <tr key={d.id} className="text-slate-300">
                    <td className="px-4 py-3 font-mono text-white">{d.name}</td>
                    <td className="px-4 py-3"><Badge tone={d.status === "ACTIVE" ? "PAID" : d.status === "UNKNOWN" ? "WARNING" : "PENDING"}>{d.status}</Badge></td>
                    <td className="px-4 py-3 text-xs">{d.owner.email}</td>
                    <td className="px-4 py-3">{money(d.purchasePriceUsdCents)}</td>
                    <td className="px-4 py-3">{money(d.salePriceUsdCents)}</td>
                    <td className="px-4 py-3 text-emerald-400">{money(d.grossMarginUsdCents)}</td>
                    <td className="px-4 py-3 text-xs">{d.expiresAt?.slice(0, 10) ?? "—"}</td>
                    <td className="px-4 py-3">
                      <Button size="sm" variant="ghost" onClick={() => syncDomain(d.id)} disabled={busy === d.id}>
                        {busy === d.id ? <Loader2 className="h-3 w-3 animate-spin" /> : null} Sync
                      </Button>
                    </td>
                  </tr>
                ))}
                {domains.length === 0 ? <tr><td colSpan={8} className="px-4 py-6 text-center text-xs text-slate-500">No domains yet.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {tab === "Orders" ? (
        <div className="space-y-3">
          <p className="text-xs text-slate-400">
            SUBMITTED / UNKNOWN orders are never re-sent — they advance only via provider status queries. Retry is available for orders that never reached the provider.
          </p>
          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-soft text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3 text-start">Domain</th>
                  <th className="px-4 py-3 text-start">Action</th>
                  <th className="px-4 py-3 text-start">Status</th>
                  <th className="px-4 py-3 text-start">Customer</th>
                  <th className="px-4 py-3 text-start">Sell</th>
                  <th className="px-4 py-3 text-start">Error</th>
                  <th className="px-4 py-3 text-start">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.map((o) => (
                  <tr key={o.id} className="text-slate-300">
                    <td className="px-4 py-3 font-mono text-white">{o.name}</td>
                    <td className="px-4 py-3">{o.action}</td>
                    <td className="px-4 py-3"><Badge tone={o.status === "COMPLETED" ? "PAID" : o.status === "REFUND_PENDING" || o.status === "FAILED" ? "FAILED" : "WARNING"}>{o.status}</Badge></td>
                    <td className="px-4 py-3 text-xs">{o.owner.email}</td>
                    <td className="px-4 py-3">{money(o.salePriceUsdCents)}</td>
                    <td className="px-4 py-3 font-mono text-xs text-red-400">{o.errorCode ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className="flex gap-1.5">
                        {["PAID", "FAILED"].includes(o.status) && !o.providerOrderId ? (
                          <Button size="sm" variant="outline" onClick={() => orderAction(o.id, "retry")} disabled={busy === o.id}>Retry</Button>
                        ) : null}
                        {o.status === "REFUND_PENDING" ? (
                          <Button size="sm" variant="outline" onClick={() => orderAction(o.id, "refund")} disabled={busy === o.id}>Mark refunded</Button>
                        ) : null}
                        {o.status === "PENDING_PAYMENT" ? (
                          <Button size="sm" variant="ghost" onClick={() => orderAction(o.id, "cancel")} disabled={busy === o.id}>Cancel</Button>
                        ) : null}
                      </span>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 ? <tr><td colSpan={7} className="px-4 py-6 text-center text-xs text-slate-500">No open orders.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {tab === "Settings" && settings ? (
        <div className="max-w-xl space-y-4 rounded-2xl border border-line p-6">
          <div>
            <Label>Active registrar provider</Label>
            <select value={settings.domainProvider ?? ""} onChange={(e) => setSettings({ ...settings, domainProvider: e.target.value || null })}
              className="mt-1 block h-10 w-full rounded-lg border border-line-strong bg-soft px-3 text-sm text-white">
              <option value="">Disabled (feature off)</option>
              {providers.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <p className="mt-1 text-xs text-slate-500">
              Registered: {providers.join(", ") || "none"} · live check: {providerOk === null ? "—" : providerOk ? "OK" : "not configured"}
            </p>
          </div>
          <div>
            <Label>Sale markup (%)</Label>
            <Input type="number" value={settings.domainMarkupPct} onChange={(e) => setSettings({ ...settings, domainMarkupPct: Number(e.target.value) })} className="mt-1" />
          </div>
          <div>
            <Label>Search cache TTL (seconds)</Label>
            <Input type="number" value={settings.domainSearchTtlSeconds} onChange={(e) => setSettings({ ...settings, domainSearchTtlSeconds: Number(e.target.value) })} className="mt-1" />
          </div>
          <div>
            <Label>Expiry warning (days before)</Label>
            <Input type="number" value={settings.domainRenewalWarningDays} onChange={(e) => setSettings({ ...settings, domainRenewalWarningDays: Number(e.target.value) })} className="mt-1" />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={settings.domainAutoRenewDefault} onChange={(e) => setSettings({ ...settings, domainAutoRenewDefault: e.target.checked })} className="h-4 w-4 accent-[var(--accent)]" />
            Default auto-renew for new registrations
          </label>
          <div className="flex gap-2">
            <Button onClick={() => saveSettings()} disabled={busy === "settings"}>
              {busy === "settings" ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Save settings
            </Button>
            <Button variant="outline" onClick={() => saveSettings({ refreshTlds: true })} disabled={busy === "settings" || !settings.domainProvider}>
              Refresh TLD catalog
            </Button>
          </div>
        </div>
      ) : null}

      {tab === "TLDs" ? (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-soft text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-4 py-3 text-start">TLD</th>
                <th className="px-4 py-3 text-start">Provider</th>
                <th className="px-4 py-3 text-start">Supported</th>
                <th className="px-4 py-3 text-start">Years</th>
                <th className="px-4 py-3 text-start">Markup override %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {tlds.map((p) => (
                <tr key={p.tld} className="text-slate-300">
                  <td className="px-4 py-3 font-mono text-white">.{p.tld}</td>
                  <td className="px-4 py-3 text-xs">{p.provider ?? "—"}</td>
                  <td className="px-4 py-3">{p.supported ? "✓" : "—"}</td>
                  <td className="px-4 py-3 text-xs">{p.minYears}–{p.maxYears}</td>
                  <td className="px-4 py-3">{p.markupOverridePct ?? "—"}</td>
                </tr>
              ))}
              {tlds.length === 0 ? <tr><td colSpan={5} className="px-4 py-6 text-center text-xs text-slate-500">No TLD policy yet — refresh the catalog from the provider in Settings.</td></tr> : null}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
