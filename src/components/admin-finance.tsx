"use client";

// Admin Finance dashboard — 7 tabs: Overview (defined metrics), Orders,
// Invoices, Payments & webhook inbox (DLQ replay), Providers (encrypted
// credentials, health), Reconciliation (difference checks + probe), Customer
// lookup (full financial profile). Admin bodies are EN (consistent with the
// other admin pages). Money arrives as STRINGS on the wire (BigInt-safe).

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Overview = {
  revenueByCurrency: Array<{ currency: string; grossMinor: string; refundsMinor: string; netMinor: string }>;
  walletLiabilities: Array<{ currency: string; availableMinor: string; heldMinor: string }>;
  invoices: { open: number; pastDue: number; outstandingByCurrency: Array<{ currency: string; outstandingMinor: string }> };
  payments24h: { succeeded: number; failed: number };
  orders: { pendingPayment: number; processing: number; completed: number; failedFulfillment: number };
  subscriptions: { active: number; pastDue: number };
  deadEvents: number;
};

type AdminOrder = {
  id: string; orderNumber: string; status: string; paymentStatus: string; fulfillmentStatus: string;
  currency: string; totalMinor: string; paidMinor: string; refundedMinor: string; createdAt: string;
  user: { id: string; email: string; name: string } | null;
  items: Array<{ sku: string; name: string; quantity: number; totalMinor: string }>;
};

type AdminInvoice = {
  id: string; invoiceNumber: string; status: string; currency: string;
  totalMinor: string; paidMinor: string; remainingMinor: string;
  issuedAt: string | null; dueAt: string | null; user: { id: string; email: string } | null;
};

type AdminTxn = {
  id: string; provider: string; method: string; status: string; currency: string;
  amountMinor: string; paidMinor: string; refundedMinor: string; providerRef: string | null;
  providerPaymentRef: string | null; failureCode: string | null; createdAt: string;
  lastSyncAt: string | null; orderNumber: string; user: { id: string; email: string } | null;
};

type AdminEvent = {
  id: string; provider: string; eventId: string; type: string; status: string;
  attempts: number; error: string | null; receivedAt: string;
};

type ProviderView = {
  providerKey: string; enabled: boolean; mode: "test" | "live"; currencies: string[] | null;
  priority: number; healthStatus: string | null; healthDetail: string | null;
  lastSuccessAt: string | null; lastErrorAt: string | null; lastErrorMessage: string | null;
  credentialsPresent: Record<string, boolean>; credentialsMasked: Record<string, string | null>;
  supportedCurrencies: string[];
};

type Finding = { code: string; severity: string; subject: string; detail: Record<string, unknown> };

type CustomerProfile = {
  user: { id: string; email: string; name: string } | null;
  profile: Record<string, unknown> | null;
  wallets: Array<{ currency: string; CASH: string; PROMO: string; REFUND: string; MANUAL: string; HELD: string }>;
  orders: Array<{ id: string; orderNumber: string; status: string; currency: string; totalMinor: string; paidMinor: string; createdAt: string }>;
  invoices: Array<{ id: string; invoiceNumber: string; status: string; currency: string; totalMinor: string; paidMinor: string }>;
  transactions: Array<{ id: string; provider: string; status: string; currency: string; amountMinor: string; createdAt: string }>;
  refunds: Array<{ id: string; amountMinor: string; currency: string; destination: string; status: string; reason: string | null }>;
};

const TABS = ["Overview", "Orders", "Invoices", "Payments", "Providers", "Reconciliation", "Customer"] as const;

function fmt(minor: string, currency: string): string {
  const n = minor.replace(/^-/, "");
  const neg = minor.startsWith("-");
  const exp = { USD: 2, EUR: 2, GBP: 2, IRR: 0, JPY: 0 }[currency] ?? 2;
  const int = exp === 0 ? n : n.slice(0, -exp) || "0";
  const frac = exp === 0 ? "" : "." + n.slice(-exp).padStart(exp, "0");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${neg ? "-" : ""}${grouped}${frac} ${currency}`;
}

const badgeTone = (s: string): string => {
  if (["COMPLETED", "PAID", "SUCCEEDED", "ok", "PROCESSED"].includes(s)) return "success";
  if (["PENDING", "PENDING_PAYMENT", "RECEIVED", "PARTIALLY_PAID", "PROCESSING"].includes(s)) return "info";
  if (["FAILED", "DEAD", "PAST_DUE", "error"].includes(s)) return "danger";
  return "neutral";
};

export function AdminFinanceView() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const [overview, setOverview] = useState<Overview | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [orderQ, setOrderQ] = useState("");
  const [invoices, setInvoices] = useState<AdminInvoice[]>([]);
  const [txns, setTxns] = useState<AdminTxn[]>([]);
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [providers, setProviders] = useState<ProviderView[]>([]);
  const [credDraft, setCredDraft] = useState<Record<string, Record<string, string>>>({});
  const [findings, setFindings] = useState<Finding[]>([]);
  const [probeTxId, setProbeTxId] = useState("");
  const [probeResult, setProbeResult] = useState<Record<string, unknown> | null>(null);
  const [customerEmail, setCustomerEmail] = useState("");
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [refundTxId, setRefundTxId] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");

  const flash = (m: string) => {
    setNote(m);
    setTimeout(() => setNote(null), 5000);
  };

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/finance/overview");
    if (res.ok) setOverview(await res.json());
  }, []);

  const loadOrders = useCallback(async () => {
    const res = await fetch(`/api/admin/finance/orders?q=${encodeURIComponent(orderQ)}`);
    if (res.ok) setOrders((await res.json()).orders ?? []);
  }, [orderQ]);

  const loadInvoices = useCallback(async () => {
    const res = await fetch("/api/admin/finance/invoices");
    if (res.ok) setInvoices((await res.json()).invoices ?? []);
  }, []);

  const loadPayments = useCallback(async () => {
    const res = await fetch("/api/admin/finance/payments");
    if (res.ok) {
      const json = await res.json();
      setTxns(json.transactions ?? []);
      setEvents(json.events ?? []);
    }
  }, []);

  const loadProviders = useCallback(async () => {
    const res = await fetch("/api/admin/finance/providers");
    if (res.ok) setProviders((await res.json()).providers ?? []);
  }, []);

  const loadRecon = useCallback(async () => {
    const res = await fetch("/api/admin/finance/reconciliation");
    if (res.ok) setFindings((await res.json()).findings ?? []);
  }, []);

  useEffect(() => {
    void loadOverview();
    void loadProviders();
  }, [loadOverview, loadProviders]);
  useEffect(() => {
    if (tab === "Orders") void loadOrders();
    if (tab === "Invoices") void loadInvoices();
    if (tab === "Payments") void loadPayments();
    if (tab === "Reconciliation") void loadRecon();
  }, [tab, loadOrders, loadInvoices, loadPayments, loadRecon]);

  async function refund(destination: "ORIGINAL_METHOD" | "WALLET") {
    if (!refundTxId) return flash("Payment ID required");
    setBusy("refund");
    try {
      const res = await fetch("/api/admin/finance/refunds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          txId: refundTxId,
          ...(refundAmount ? { amountMinor: refundAmount } : {}),
          destination,
          reason: refundReason,
        }),
      });
      flash(res.ok ? `Refund initiated (${destination.toLowerCase()})` : `Refund failed: ${(await res.json()).error ?? res.status}`);
    } finally {
      setBusy(null);
    }
  }

  async function saveProvider(p: ProviderView, enabled?: boolean) {
    setBusy(`provider-${p.providerKey}`);
    try {
      const draft = credDraft[p.providerKey] ?? {};
      const res = await fetch("/api/admin/finance/providers", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerKey: p.providerKey,
          ...(enabled !== undefined ? { enabled } : {}),
          ...(Object.keys(draft).length ? { credentials: draft } : {}),
        }),
      });
      flash(res.ok ? `${p.providerKey} saved` : `Save failed: ${(await res.json()).error ?? res.status}`);
      if (res.ok) {
        setCredDraft((d) => ({ ...d, [p.providerKey]: {} }));
        await loadProviders();
      }
    } finally {
      setBusy(null);
    }
  }

  async function health(p: ProviderView) {
    setBusy(`health-${p.providerKey}`);
    try {
      const res = await fetch("/api/admin/finance/providers/health", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providerKey: p.providerKey }),
      });
      const json = await res.json();
      flash(`${p.providerKey}: ${json.ok ? "healthy" : `UNHEALTHY — ${json.detail ?? "unknown"}`}`);
      await loadProviders();
    } finally {
      setBusy(null);
    }
  }

  async function replay(eventId: string) {
    setBusy(`replay-${eventId}`);
    try {
      const res = await fetch("/api/admin/finance/events/replay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId }),
      });
      flash(res.ok ? "Event replayed" : `Replay failed: ${(await res.json()).error ?? res.status}`);
      await loadPayments();
    } finally {
      setBusy(null);
    }
  }

  async function runProbe(sync: boolean) {
    if (!probeTxId) return flash("Payment ID required");
    setBusy("probe");
    try {
      const res = await fetch("/api/admin/finance/reconciliation/probe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ txId: probeTxId, sync }),
      });
      setProbeResult(await res.json());
    } finally {
      setBusy(null);
    }
  }

  async function resolveFinding(f: Finding) {
    const noteText = window.prompt(`Resolution note for ${f.code} (${f.subject}) — REQUIRED:`);
    if (!noteText) return;
    const res = await fetch("/api/admin/finance/reconciliation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: f.code, subject: f.subject, action: "noted", note: noteText }),
    });
    flash(res.ok ? "Finding resolved with audit note" : "Resolve failed");
    await loadRecon();
  }

  async function lookupCustomer() {
    if (!customerEmail) return;
    setBusy("customer");
    try {
      // Resolve email → id via the orders list endpoint (same admin surface).
      const res = await fetch(`/api/admin/finance/orders?q=${encodeURIComponent(customerEmail)}&take=1`);
      const json = await res.json();
      const first = (json.orders ?? [])[0];
      if (!first?.user?.id) {
        setCustomer(null);
        flash("No financial record found for that email");
        return;
      }
      const profRes = await fetch(`/api/admin/finance/customers/${first.user.id}`);
      if (profRes.ok) setCustomer(await profRes.json());
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      {note ? <div className="rounded-xl border border-line bg-surface/60 p-3 text-sm text-slate-300">{note}</div> : null}

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Button key={t} variant={tab === t ? "primary" : "outline"} size="sm" onClick={() => setTab(t)}>
            {t}
          </Button>
        ))}
      </div>

      {busy ? <Loader2 className="animate-spin" /> : null}

      {/* ---------------- Overview ---------------- */}
      {tab === "Overview" && overview ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-line p-5">
            <h3 className="mb-3 font-bold">Revenue by currency (provider payments)</h3>
            {overview.revenueByCurrency.length === 0 ? <p className="text-sm text-slate-400">No settled payments yet.</p> : null}
            {overview.revenueByCurrency.map((r) => (
              <div key={r.currency} className="flex justify-between border-b border-line py-1.5 text-sm">
                <span className="font-mono">{r.currency}</span>
                <span>
                  gross {fmt(r.grossMinor, r.currency)} · refunds {fmt(r.refundsMinor, r.currency)} · <strong>net {fmt(r.netMinor, r.currency)}</strong>
                </span>
              </div>
            ))}
            <p className="mt-3 text-xs text-slate-500">
              Gross = Σ settled provider payments. Wallet credits are liabilities, not revenue. Payments 24h: {overview.payments24h.succeeded} ok / {overview.payments24h.failed} failed.
            </p>
          </div>
          <div className="rounded-2xl border border-line p-5">
            <h3 className="mb-3 font-bold">Wallet liabilities (per currency)</h3>
            {overview.walletLiabilities.length === 0 ? <p className="text-sm text-slate-400">No wallet balances.</p> : null}
            {overview.walletLiabilities.map((w) => (
              <div key={w.currency} className="flex justify-between border-b border-line py-1.5 text-sm">
                <span className="font-mono">{w.currency}</span>
                <span>
                  available {fmt(w.availableMinor, w.currency)} · held {fmt(w.heldMinor, w.currency)}
                </span>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-line p-5">
            <h3 className="mb-3 font-bold">Documents & orders</h3>
            <ul className="space-y-1 text-sm">
              <li>Invoices open: {overview.invoices.open} · past due: {overview.invoices.pastDue}</li>
              {overview.invoices.outstandingByCurrency.map((o) => (
                <li key={o.currency}>
                  Outstanding {o.currency}: {fmt(o.outstandingMinor, o.currency)}
                </li>
              ))}
              <li>Orders — pending {overview.orders.pendingPayment} · processing {overview.orders.processing} · completed {overview.orders.completed} · fulfillment-failed {overview.orders.failedFulfillment}</li>
              <li>Subscriptions — active {overview.subscriptions.active} · past due {overview.subscriptions.pastDue}</li>
              <li className={overview.deadEvents > 0 ? "font-bold text-red-400" : ""}>Dead webhook events (DLQ): {overview.deadEvents}</li>
            </ul>
          </div>
        </div>
      ) : null}

      {/* ---------------- Orders ---------------- */}
      {tab === "Orders" ? (
        <div className="space-y-3">
          <div className="flex gap-2">
            <Input placeholder="Search order number or customer email" value={orderQ} onChange={(e) => setOrderQ(e.target.value)} className="max-w-sm" />
            <Button variant="outline" size="sm" onClick={() => void loadOrders()}>Search</Button>
          </div>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-sm">
              <thead className="bg-surface/60 text-slate-400">
                <tr><th className="p-2 text-left">Number</th><th className="p-2 text-left">Customer</th><th className="p-2 text-left">Status</th><th className="p-2 text-left">Payment</th><th className="p-2 text-left">Fulfillment</th><th className="p-2 text-right">Total</th><th className="p-2 text-right">Paid</th></tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-t border-line">
                    <td className="p-2 font-mono text-xs">{o.orderNumber}</td>
                    <td className="p-2">{o.user?.email ?? "—"}</td>
                    <td className="p-2"><Badge tone={badgeTone(o.status)}>{o.status}</Badge></td>
                    <td className="p-2"><Badge tone={badgeTone(o.paymentStatus)}>{o.paymentStatus}</Badge></td>
                    <td className="p-2"><Badge tone={badgeTone(o.fulfillmentStatus)}>{o.fulfillmentStatus}</Badge></td>
                    <td className="p-2 text-right font-mono">{fmt(o.totalMinor, o.currency)}</td>
                    <td className="p-2 text-right font-mono">{fmt(o.paidMinor, o.currency)}</td>
                  </tr>
                ))}
                {orders.length === 0 ? <tr><td colSpan={7} className="p-4 text-center text-slate-400">No orders.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* ---------------- Invoices ---------------- */}
      {tab === "Invoices" ? (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-sm">
            <thead className="bg-surface/60 text-slate-400">
              <tr><th className="p-2 text-left">Number</th><th className="p-2 text-left">Customer</th><th className="p-2 text-left">Status</th><th className="p-2 text-right">Total</th><th className="p-2 text-right">Remaining</th><th className="p-2 text-left">Due</th><th className="p-2" /></tr>
            </thead>
            <tbody>
              {invoices.map((i) => (
                <tr key={i.id} className="border-t border-line">
                  <td className="p-2 font-mono text-xs">{i.invoiceNumber}</td>
                  <td className="p-2">{i.user?.email ?? "—"}</td>
                  <td className="p-2"><Badge tone={badgeTone(i.status)}>{i.status}</Badge></td>
                  <td className="p-2 text-right font-mono">{fmt(i.totalMinor, i.currency)}</td>
                  <td className="p-2 text-right font-mono">{fmt(i.remainingMinor, i.currency)}</td>
                  <td className="p-2 text-xs">{i.dueAt?.slice(0, 10) ?? "—"}</td>
                  <td className="p-2"><a className="text-xs underline" href={`/api/billing/v2/invoices/${i.id}?format=html`} target="_blank" rel="noreferrer">open</a></td>
                </tr>
              ))}
              {invoices.length === 0 ? <tr><td colSpan={7} className="p-4 text-center text-slate-400">No invoices.</td></tr> : null}
            </tbody>
          </table>
        </div>
      ) : null}

      {/* ---------------- Payments + refunds + webhook inbox ---------------- */}
      {tab === "Payments" ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-line p-5">
            <h3 className="mb-3 font-bold">Initiate refund (money-touching — always audited)</h3>
            <div className="grid gap-3 md:grid-cols-4">
              <div><Label>Payment tx id</Label><Input value={refundTxId} onChange={(e) => setRefundTxId(e.target.value)} /></div>
              <div><Label>Amount minor (blank = full)</Label><Input value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} placeholder="e.g. 1200" /></div>
              <div><Label>Reason</Label><Input value={refundReason} onChange={(e) => setRefundReason(e.target.value)} /></div>
              <div className="flex items-end gap-2">
                <Button size="sm" onClick={() => void refund("ORIGINAL_METHOD")} disabled={busy === "refund"}>→ original method</Button>
                <Button size="sm" variant="outline" onClick={() => void refund("WALLET")} disabled={busy === "refund"}>→ wallet credit</Button>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-sm">
              <thead className="bg-surface/60 text-slate-400">
                <tr><th className="p-2 text-left">Provider</th><th className="p-2 text-left">Status</th><th className="p-2 text-right">Amount</th><th className="p-2 text-left">Order</th><th className="p-2 text-left">Customer</th><th className="p-2 text-left">Ref</th><th className="p-2 text-left">Created</th></tr>
              </thead>
              <tbody>
                {txns.map((t) => (
                  <tr key={t.id} className="border-t border-line">
                    <td className="p-2">{t.provider} <span className="text-xs text-slate-500">({t.method.toLowerCase()})</span></td>
                    <td className="p-2"><Badge tone={badgeTone(t.status)}>{t.status}</Badge>{t.failureCode ? <span className="ms-1 text-xs text-red-400">{t.failureCode}</span> : null}</td>
                    <td className="p-2 text-right font-mono">{fmt(t.amountMinor, t.currency)}</td>
                    <td className="p-2 font-mono text-xs">{t.orderNumber}</td>
                    <td className="p-2">{t.user?.email ?? "—"}</td>
                    <td className="p-2 font-mono text-xs">{t.providerPaymentRef ?? t.providerRef ?? "—"}</td>
                    <td className="p-2 text-xs">{t.createdAt.slice(0, 16).replace("T", " ")}</td>
                  </tr>
                ))}
                {txns.length === 0 ? <tr><td colSpan={7} className="p-4 text-center text-slate-400">No payments.</td></tr> : null}
              </tbody>
            </table>
          </div>
          <div>
            <h3 className="mb-2 font-bold">Webhook inbox (FAILED retries automatically; DEAD = replay)</h3>
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-sm">
                <thead className="bg-surface/60 text-slate-400">
                  <tr><th className="p-2 text-left">Provider</th><th className="p-2 text-left">Type</th><th className="p-2 text-left">Status</th><th className="p-2 text-right">Attempts</th><th className="p-2 text-left">Error</th><th className="p-2" /></tr>
                </thead>
                <tbody>
                  {events.map((ev) => (
                    <tr key={ev.id} className="border-t border-line">
                      <td className="p-2">{ev.provider}</td>
                      <td className="p-2 font-mono text-xs">{ev.type}</td>
                      <td className="p-2"><Badge tone={badgeTone(ev.status)}>{ev.status}</Badge></td>
                      <td className="p-2 text-right">{ev.attempts}</td>
                      <td className="p-2 max-w-64 truncate text-xs text-red-400">{ev.error ?? ""}</td>
                      <td className="p-2">{ev.status === "DEAD" || ev.status === "FAILED" ? <Button size="sm" variant="outline" onClick={() => void replay(ev.id)}>Replay</Button> : null}</td>
                    </tr>
                  ))}
                  {events.length === 0 ? <tr><td colSpan={6} className="p-4 text-center text-slate-400">No webhook events yet.</td></tr> : null}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}

      {/* ---------------- Providers ---------------- */}
      {tab === "Providers" ? (
        <div className="space-y-4">
          {providers.map((p) => (
            <div key={p.providerKey} className="rounded-2xl border border-line p-5">
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <h3 className="font-bold">{p.providerKey}</h3>
                <Badge tone={p.mode === "live" ? "danger" : "info"}>{p.mode.toUpperCase()}</Badge>
                <Badge tone={p.enabled ? "success" : "neutral"}>{p.enabled ? "ENABLED" : "DISABLED"}</Badge>
                <Badge tone={badgeTone(p.healthStatus ?? "")}>health: {p.healthStatus ?? "unknown"}</Badge>
                {p.healthDetail ? <span className="text-xs text-slate-400">{p.healthDetail}</span> : null}
              </div>
              <p className="mb-2 text-xs text-slate-400">
                Supported currencies: {p.supportedCurrencies.join(", ") || "—"} · accepted: {p.currencies?.join(", ") || "adapter default"}
                {p.lastErrorAt ? ` · last error ${p.lastErrorAt.slice(0, 16)}: ${p.lastErrorMessage ?? ""}` : ""}
              </p>
              <div className="grid gap-3 md:grid-cols-3">
                {Object.keys(p.credentialsPresent).map((field) => (
                  <div key={field}>
                    <Label>{field} {p.credentialsPresent[field] ? <span className="text-xs text-slate-500">({p.credentialsMasked[field]})</span> : <span className="text-xs text-red-400">(missing)</span>}</Label>
                    <Input
                      type="password"
                      placeholder={p.credentialsPresent[field] ? "keep existing" : "paste secret"}
                      value={credDraft[p.providerKey]?.[field] ?? ""}
                      onChange={(e) =>
                        setCredDraft((d) => ({ ...d, [p.providerKey]: { ...(d[p.providerKey] ?? {}), [field]: e.target.value } }))
                      }
                    />
                  </div>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <Button size="sm" onClick={() => void saveProvider(p)} disabled={busy === `provider-${p.providerKey}`}>Save</Button>
                <Button size="sm" variant="outline" onClick={() => void saveProvider(p, !p.enabled)}>{p.enabled ? "Disable" : "Enable"}</Button>
                <Button size="sm" variant="outline" onClick={() => void health(p)}>Health check</Button>
              </div>
            </div>
          ))}
          {providers.length === 0 ? <p className="text-sm text-slate-400">No provider configs yet — Stripe/Dodo appear here once saved. Credentials are AES-256-GCM encrypted at rest.</p> : null}
        </div>
      ) : null}

      {/* ---------------- Reconciliation ---------------- */}
      {tab === "Reconciliation" ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-line p-5">
            <h3 className="mb-3 font-bold">Provider probe (internal vs provider truth)</h3>
            <div className="flex flex-wrap items-end gap-2">
              <div><Label>Payment tx id</Label><Input value={probeTxId} onChange={(e) => setProbeTxId(e.target.value)} /></div>
              <Button size="sm" variant="outline" onClick={() => void runProbe(false)}>Probe</Button>
              <Button size="sm" onClick={() => void runProbe(true)}>Probe + sync</Button>
            </div>
            {probeResult ? <pre className="mt-3 overflow-x-auto rounded-lg bg-black/40 p-3 text-xs">{JSON.stringify(probeResult, null, 2)}</pre> : null}
          </div>
          <div>
            <h3 className="mb-2 font-bold">Differences ({findings.length})</h3>
            <div className="space-y-2">
              {findings.map((f, idx) => (
                <div key={`${f.code}-${f.subject}-${idx}`} className={cn("rounded-xl border p-3 text-sm", f.severity === "critical" ? "border-red-500/40 bg-red-500/5" : "border-line")}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <Badge tone={f.severity === "critical" ? "danger" : "info"}>{f.code}</Badge>
                      <span className="ms-2 font-mono text-xs">{f.subject}</span>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => void resolveFinding(f)}>Resolve with note</Button>
                  </div>
                  <pre className="mt-2 overflow-x-auto text-xs text-slate-400">{JSON.stringify(f.detail)}</pre>
                </div>
              ))}
              {findings.length === 0 ? <p className="text-sm text-slate-400">No differences found. Every check passed.</p> : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* ---------------- Customer lookup ---------------- */}
      {tab === "Customer" ? (
        <div className="space-y-4">
          <div className="flex gap-2">
            <Input placeholder="customer email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} className="max-w-sm" />
            <Button size="sm" variant="outline" onClick={() => void lookupCustomer()}>Look up</Button>
          </div>
          {customer ? (
            <div className="space-y-3">
              <div className="rounded-2xl border border-line p-4 text-sm">
                <strong>{customer.user?.name}</strong> · {customer.user?.email}
                <div className="mt-2 grid gap-2 md:grid-cols-2">
                  {customer.wallets.map((w) => (
                    <div key={w.currency} className="rounded-lg border border-line p-2 font-mono text-xs">
                      {w.currency}: CASH {w.CASH} · PROMO {w.PROMO} · REFUND {w.REFUND} · MANUAL {w.MANUAL} · HELD {w.HELD}
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-2xl border border-line p-4">
                  <h4 className="mb-2 font-bold">Recent orders</h4>
                  <ul className="space-y-1 text-xs">
                    {customer.orders.slice(0, 10).map((o) => (
                      <li key={o.id} className="flex justify-between">
                        <span className="font-mono">{o.orderNumber}</span>
                        <span>{o.status} · {fmt(o.totalMinor, o.currency)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-line p-4">
                  <h4 className="mb-2 font-bold">Recent refunds</h4>
                  <ul className="space-y-1 text-xs">
                    {customer.refunds.slice(0, 10).map((r) => (
                      <li key={r.id} className="flex justify-between">
                        <span>{r.destination.toLowerCase()} {r.reason ? `— ${r.reason}` : ""}</span>
                        <span>{r.status} · {fmt(r.amountMinor, r.currency)}</span>
                      </li>
                    ))}
                    {customer.refunds.length === 0 ? <li className="text-slate-400">None.</li> : null}
                  </ul>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
