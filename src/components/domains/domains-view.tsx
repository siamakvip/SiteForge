"use client";

// Customer Domains view — search + suggestions + purchase + asset list.
// Every money action goes through the API (which re-verifies availability and
// price at the provider); this component only renders what the server says.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, Globe, Search, Sparkles, ExternalLink } from "lucide-react";
import { makeT } from "@/i18n/client";
import { captureGrowthAttributionFromUrl, getGrowthAttributionEventId } from "@/lib/growth-attribution";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn, formatDate } from "@/lib/utils";

export type DomainRow = {
  id: string;
  name: string;
  unicodeName: string | null;
  tld: string;
  status: string;
  expiresAt: string | null;
  autoRenew: boolean;
  salePriceUsdCents: number | null;
  currency: string;
  createdAt: string;
  siteDomains: { id: string; siteId: string; domain: string; status: string }[];
};

export type PendingOrderRow = {
  id: string;
  action: string;
  status: string;
  name: string;
  createdAt: string;
};

type SearchRow = {
  name: string;
  unicodeName?: string;
  status: string;
  purchaseUsdCents: number | null;
  renewUsdCents: number | null;
  saleUsdCents: number | null;
  premium: boolean;
  reason?: string;
};

type Suggestion = { name: string; pattern: string; row: SearchRow };

const STATUS_TONES: Record<string, string> = {
  ACTIVE: "PAID", PENDING_REGISTRATION: "PENDING", REGISTERING: "PENDING",
  REGISTRATION_FAILED: "FAILED", RENEWAL_PENDING: "PENDING", EXPIRING: "WARNING",
  EXPIRED: "FAILED", TRANSFER_PENDING: "PENDING", SUSPENDED: "FAILED",
  REDEMPTION: "WARNING", CANCELLED: "FAILED", UNKNOWN: "WARNING",
};

export function DomainsView({
  locale,
  enabled,
  provider,
  initialDomains,
  pendingOrders,
}: {
  locale: string;
  enabled: boolean;
  provider: string | null;
  initialDomains: DomainRow[];
  pendingOrders: PendingOrderRow[];
}) {
  const t = makeT(locale);
  const router = useRouter();
  const [domains, setDomains] = useState(initialDomains);
  const [orders] = useState(pendingOrders);

  // Capture `?growth=<eventId>` once (offer CTA landing) for this tab.
  useEffect(() => {
    captureGrowthAttributionFromUrl();
  }, []);

  // search state
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchRow[] | null>(null);
  const [searching, setSearching] = useState(false);

  // suggest state
  const [brand, setBrand] = useState("");
  const [industry, setIndustry] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
  const [suggesting, setSuggesting] = useState(false);

  // purchase state
  const [buying, setBuying] = useState<SearchRow | null>(null);
  const [contact, setContact] = useState({ firstName: "", lastName: "", email: "", phone: "", address1: "", address2: "", city: "", state: "", zip: "", country: "", companyName: "" });
  const [years, setYears] = useState(1);
  // Auto-renew is NOT offered: registrar-side auto-renew bills the PLATFORM's
  // own payment method and there is no customer funding mechanism yet
  // (finance phase). Always false, per the financing guard on the server.
  const [terms, setTerms] = useState(false);
  const [purchasing, setPurchasing] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err" | "info"; text: string } | null>(null);

  async function runSearch(e?: React.FormEvent) {
    e?.preventDefault();
    if (!query.trim() || !enabled) return;
    setSearching(true);
    setSuggestions(null);
    setMessage(null);
    try {
      const res = await fetch("/api/domains/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ names: [query.trim()] }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.code ?? "DOMAIN_INVALID");
      setResults(json.results ?? []);
    } catch (err) {
      setMessage({ kind: "err", text: err instanceof Error ? err.message : "error" });
    } finally {
      setSearching(false);
    }
  }

  async function runSuggest(e?: React.FormEvent) {
    e?.preventDefault();
    if (brand.trim().length < 2 || !enabled) return;
    setSuggesting(true);
    setResults(null);
    setMessage(null);
    try {
      const res = await fetch("/api/domains/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brand: brand.trim(), industry: industry.trim() || undefined, locale }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.code ?? "error");
      setSuggestions(json.suggestions ?? []);
    } catch (err) {
      setMessage({ kind: "err", text: err instanceof Error ? err.message : "error" });
    } finally {
      setSuggesting(false);
    }
  }

  async function purchase(e: React.FormEvent) {
    e?.preventDefault();
    if (!buying) return;
    setPurchasing(true);
    setMessage(null);
    try {
      const res = await fetch("/api/domains/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: buying.name, years, autoRenew: false, acceptTerms: terms, contact, growthEventId: getGrowthAttributionEventId() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.code ?? "error");
      if (json.mode === "redirect") {
        setMessage({ kind: "info", text: t("dmt.purchaseRedirect") });
        window.location.href = json.redirectUrl;
        return;
      }
      setMessage({ kind: "ok", text: t("dmt.purchaseOk") });
      setBuying(null);
      router.refresh();
    } catch (err) {
      setMessage({ kind: "err", text: err instanceof Error ? err.message : "error" });
    } finally {
      setPurchasing(false);
    }
  }

  const priceLabel = (row: SearchRow) => (row.saleUsdCents !== null ? `$${(row.saleUsdCents / 100).toFixed(2)}` : "—");
  const statusLabel = (s: string) => {
    const map: Record<string, string> = { Available: t("dmt.available"), Taken: t("dmt.taken"), Premium: t("dmt.premium"), Unsupported: t("dmt.unsupported"), Unknown: t("dmt.unknown") };
    return map[s] ?? s;
  };
  const assetStatusLabel = (s: string) => {
    const map: Record<string, string> = {
      ACTIVE: t("dmt.paid"), EXPIRING: t("dmt.expiringSoon"), EXPIRED: t("dmt.expired"),
      PENDING_REGISTRATION: t("dmt.pending"), REGISTERING: t("dmt.pending"),
      RENEWAL_PENDING: t("dmt.pending"), TRANSFER_PENDING: t("dmt.pending"),
      REGISTRATION_FAILED: t("dmt.unknown"), SUSPENDED: t("dmt.unknown"),
      REDEMPTION: t("dmt.unknown"), CANCELLED: t("dmt.unknown"), UNKNOWN: t("dmt.unknown"),
    };
    return map[s] ?? s;
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{t("dmt.title")}</h1>
        <p className="mt-1.5 text-sm text-slate-400">{t("dmt.sub")}</p>
        {provider ? (
          <p className="mt-2 text-xs text-slate-500">
            <Globe className="me-1 inline h-3 w-3" /> provider: <span className="font-mono">{provider}</span>
          </p>
        ) : null}
      </div>

      {!enabled ? (
        <div className="rounded-2xl border border-line bg-soft p-6 text-sm text-slate-400">{t("dmt.notConfigured")}</div>
      ) : null}

      {message ? (
        <div className={cn("rounded-xl border p-4 text-sm", message.kind === "ok" ? "border-emerald-800 bg-emerald-950/40 text-emerald-300" : message.kind === "info" ? "border-line bg-soft text-slate-300" : "border-red-900 bg-red-950/40 text-red-300")}>
          {message.text}
        </div>
      ) : null}

      {orders.length > 0 ? (
        <div className="rounded-2xl border border-line bg-soft/50 p-5">
          <h2 className="text-sm font-semibold text-white">{t("dmt.pending")}</h2>
          <ul className="mt-3 space-y-2">
            {orders.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 text-sm">
                <Link href={`/dashboard/domains/${o.id}`} className="font-mono text-slate-300 hover:text-white">
                  {o.name} <ExternalLink className="inline h-3 w-3" />
                </Link>
                <Badge tone={o.status === "REFUND_PENDING" ? "FAILED" : "PENDING"}>{o.status}</Badge>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {enabled ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Search */}
          <form onSubmit={runSearch} className="rounded-2xl border border-line p-5">
            <h2 className="text-sm font-semibold text-white">{t("dmt.searchTitle")}</h2>
            <div className="mt-3 flex gap-2">
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("dmt.searchPlaceholder")} dir="ltr" className="flex-1" />
              <Button type="submit" disabled={searching || !query.trim()}>
                {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                {t("dmt.searchBtn")}
              </Button>
            </div>
            {results ? (
              <ul className="mt-4 space-y-2">
                {results.map((r) => (
                  <li key={r.name} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-soft/50 px-4 py-3">
                    <span className="font-mono text-sm text-white" dir="ltr">{r.unicodeName && r.unicodeName !== r.name ? `${r.unicodeName} (${r.name})` : r.name}</span>
                    <span className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-white">{priceLabel(r)}</span>
                      <Badge tone={r.status === "Available" ? "PAID" : r.status === "Premium" ? "WARNING" : r.status === "Taken" ? "FAILED" : "PENDING"}>
                        {statusLabel(r.status)}
                      </Badge>
                      {(r.status === "Available" || r.status === "Premium") && (
                        <Button type="button" size="sm" onClick={() => { setBuying(r); setMessage(null); }}>
                          {t("dmt.buy")}
                        </Button>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </form>

          {/* Suggestions */}
          <form onSubmit={runSuggest} className="rounded-2xl border border-line p-5">
            <h2 className="text-sm font-semibold text-white"><Sparkles className="me-1 inline h-4 w-4 text-accent" /> {t("dmt.suggestTitle")}</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <Input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder={t("dmt.suggestBrand")} />
              <Input value={industry} onChange={(e) => setIndustry(e.target.value)} placeholder={t("dmt.suggestIndustry")} />
            </div>
            <Button type="submit" variant="outline" size="sm" className="mt-3" disabled={suggesting || brand.trim().length < 2}>
              {suggesting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {t("dmt.suggestBtn")}
            </Button>
            {suggestions && suggestions.length > 0 ? (
              <ul className="mt-4 space-y-2">
                {suggestions.map((s) => (
                  <li key={s.name} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-soft/50 px-4 py-2.5">
                    <span className="font-mono text-sm text-white" dir="ltr">{s.name}</span>
                    <span className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-white">{priceLabel(s.row)}</span>
                      <Button type="button" size="sm" variant="outline" onClick={() => { setQuery(s.name); setResults([s.row]); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                        {t("dmt.searchTitle")}
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            ) : suggestions && suggestions.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">—</p>
            ) : null}
          </form>
        </div>
      ) : null}

      {/* Purchase form */}
      {buying ? (
        <form onSubmit={purchase} className="rounded-2xl border border-accent/40 bg-soft/40 p-6">
          <h2 className="text-lg font-bold text-white">
            {t("dmt.buy")} — <span className="font-mono" dir="ltr">{buying.unicodeName && buying.unicodeName !== buying.name ? `${buying.unicodeName} (${buying.name})` : buying.name}</span>
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="d-years">{t("dmt.years")}</Label>
              <select id="d-years" value={years} onChange={(e) => setYears(Number(e.target.value))} className="mt-1 block h-10 w-full rounded-lg border border-line-strong bg-soft px-3 text-sm text-white">
                {[1, 2, 3, 5, 10].map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
              <p className="mt-1 text-xs text-slate-500">{t("dmt.col.price")}: <span className="font-semibold text-white">${(((buying.saleUsdCents ?? 0) * years) / 100).toFixed(2)}</span></p>
            </div>
            <div className="flex items-end">
              <p className="text-xs text-slate-500">{t("dmt.autoRenewUnavailable")}</p>
            </div>
          </div>
          <h3 className="mt-5 text-sm font-semibold text-white">{t("dmt.contactInfo")}</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {([["firstName", t("dmt.firstName")], ["lastName", t("dmt.lastName")], ["email", t("dmt.email")], ["phone", t("dmt.phone")], ["address1", t("dmt.address1")], ["address2", t("dmt.address2")], ["city", t("dmt.city")], ["state", t("dmt.state")], ["zip", t("dmt.zip")], ["country", t("dmt.country")], ["companyName", t("dmt.companyName")]] as const).map(([key, label]) => (
              <div key={key}>
                <Label htmlFor={`d-${key}`}>{label}</Label>
                <Input id={`d-${key}`} value={contact[key]} onChange={(e) => setContact({ ...contact, [key]: e.target.value })} className="mt-1" />
              </div>
            ))}
          </div>
          <label className="mt-4 flex items-start gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--accent)]" />
            {t("dmt.terms")}
          </label>
          <div className="mt-5 flex gap-2">
            <Button type="submit" disabled={purchasing || !terms}>
              {purchasing ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {t("dmt.buy")}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setBuying(null)}>{t("dmt.backToList")}</Button>
          </div>
        </form>
      ) : null}

      {/* My domains */}
      <div>
        <h2 className="text-lg font-bold text-white">{t("dmt.title")}</h2>
        {domains.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-line bg-soft/40 p-6 text-sm text-slate-400">{t("dmt.empty")}</p>
        ) : (
          <div className="mt-4 overflow-hidden rounded-2xl border border-line">
            <table className="w-full text-sm">
              <thead className="bg-soft text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3 text-start">{t("dmt.col.domain")}</th>
                  <th className="px-4 py-3 text-start">{t("dmt.col.status")}</th>
                  <th className="px-4 py-3 text-start">{t("dmt.col.expires")}</th>
                  <th className="px-4 py-3 text-start">{t("dmt.col.autoRenew")}</th>
                  <th className="px-4 py-3 text-start">{t("dmt.col.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {domains.map((d) => (
                  <tr key={d.id} className="text-slate-300">
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/domains/${d.id}`} className="font-mono text-white hover:underline" dir="ltr">{d.name}</Link>
                      {d.siteDomains.length > 0 ? (
                        <span className="ms-2 text-xs text-emerald-400">● {d.siteDomains.length}</span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3"><Badge tone={STATUS_TONES[d.status] ?? "PENDING"}>{assetStatusLabel(d.status)}</Badge></td>
                    <td className="px-4 py-3">{d.expiresAt ? formatDate(new Date(d.expiresAt), locale) : "—"}</td>
                    <td className="px-4 py-3">{d.autoRenew ? "✓" : "—"}</td>
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/domains/${d.id}`} className="text-xs font-semibold text-accent hover:underline">{t("dmt.manage")}</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
