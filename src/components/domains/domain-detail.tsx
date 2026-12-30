"use client";

// Domain detail view — asset management (nameservers, auto-renew, renew,
// attach to site) or pending-order status. The server has already enforced
// ownership; the UI mirrors provider capability flags so unsupported actions
// are never rendered (spec §2-F).

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { makeT } from "@/i18n/client";
import { captureGrowthAttributionFromUrl, getGrowthAttributionEventId } from "@/lib/growth-attribution";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn, formatDate } from "@/lib/utils";

export type DomainDetailData = {
  kind: "domain" | "order";
  domain: {
    id: string; name: string; unicodeName: string | null; tld: string; status: string;
    expiresAt: string | null; registeredAt: string | null; autoRenew: boolean;
    nameservers: string[]; salePriceUsdCents: number | null; currency: string;
    contactMasked: boolean;
    siteDomains: { id: string; siteId: string; domain: string; status: string }[];
  } | null;
  order: {
    id: string; action: string; status: string; name: string; periodYears: number;
    salePriceUsdCents: number; errorCode: string | null; errorMessage: string | null;
    createdAt: string;
  } | null;
  events: { id: string; type: string; detail: Record<string, unknown> | null; actorRole: string | null; createdAt: string }[];
  sites: { id: string; name: string }[];
  providerCapabilities: string[];
};

export function DomainDetailView({ data, locale }: { data: DomainDetailData; locale: string }) {
  const t = makeT(locale);
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [ns, setNs] = useState((data.domain?.nameservers ?? []).join(", "));
  const [attachSite, setAttachSite] = useState("");
  const [renewYears, setRenewYears] = useState(1);

  // Capture `?growth=<eventId>` once (offer CTA landing) for this tab.
  useEffect(() => {
    captureGrowthAttributionFromUrl();
  }, []);

  const domain = data.domain;
  const order = data.order;
  const caps = new Set(data.providerCapabilities);

  async function call(action: string, fn: () => Promise<Response>, okText?: string) {
    setBusy(action);
    setMessage(null);
    try {
      const res = await fn();
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.code ?? json.error ?? "error");
      setMessage({ kind: "ok", text: okText ?? "" });
      router.refresh();
      return json;
    } catch (err) {
      setMessage({ kind: "err", text: err instanceof Error ? err.message : "error" });
      return null;
    } finally {
      setBusy(null);
    }
  }

  const saveNs = () =>
    call("ns", () => fetch(`/api/domains/${domain!.id}/nameservers`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nameservers: ns.split(",").map((x) => x.trim()).filter(Boolean) }),
    }), t("dmt.nameserversSaved"));

  const toggleAutoRenew = () =>
    call("autorenew", () => fetch(`/api/domains/${domain!.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ autoRenew: !domain!.autoRenew }),
    }));

  // Registrant contact verification (clientHold risk) — read straight from
  // the registrar; the server records a WARNING event when unverified.
  const [contactVerification, setContactVerification] = useState<null | { verified: boolean | null; verifyBy: string | null; note: string | null }>(null);
  const checkContactVerification = async () => {
    const json = await call("contact-verification", () => fetch(`/api/domains/${domain!.id}/contact-verification`));
    if (json && typeof json === "object" && "verified" in json) {
      setContactVerification({ verified: json.verified, verifyBy: json.verifyBy ?? null, note: json.note ?? null });
    }
  };

  const renew = () =>
    call("renew", () => fetch(`/api/domains/${domain!.id}/renew`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ years: renewYears, growthEventId: getGrowthAttributionEventId() }),
    }));

  const attach = (siteId: string | null) =>
    call("attach", () => fetch(`/api/domains/${domain!.id}/attach`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ siteId }),
    }), siteId ? t("dmt.attached") : t("dmt.detached"));

  const isActive = domain?.status === "ACTIVE" || domain?.status === "EXPIRING" || domain?.status === "EXPIRED" || domain?.status === "RENEWAL_PENDING";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/dashboard/domains" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="h-4 w-4" /> {t("dmt.backToList")}
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-mono text-2xl font-bold text-white" dir="ltr">
          {domain ? (domain.unicodeName && domain.unicodeName !== domain.name ? `${domain.unicodeName} (${domain.name})` : domain.name) : order?.name}
        </h1>
        {domain ? <Badge tone={domain.status === "ACTIVE" ? "PAID" : domain.status === "EXPIRING" ? "WARNING" : domain.status === "EXPIRED" ? "FAILED" : "PENDING"}>{domain.status}</Badge> : null}
        {order ? <Badge tone={order.status === "COMPLETED" ? "PAID" : order.status === "REFUND_PENDING" ? "FAILED" : "PENDING"}>{order.status}</Badge> : null}
      </div>

      {message ? (
        <div className={cn("rounded-xl border p-4 text-sm", message.kind === "ok" ? "border-emerald-800 bg-emerald-950/40 text-emerald-300" : "border-red-900 bg-red-950/40 text-red-300")}>
          {message.text}
        </div>
      ) : null}

      {/* Order-only view (pending purchase) */}
      {!domain && order ? (
        <div className="rounded-2xl border border-line p-6 text-sm text-slate-300">
          <p className="font-semibold text-white">{order.action} — {order.periodYears}y · ${(order.salePriceUsdCents / 100).toFixed(2)}</p>
          <p className="mt-2 text-slate-400">{order.createdAt.slice(0, 19).replace("T", " ")} UTC</p>
          {order.errorCode ? <p className="mt-3 font-mono text-xs text-red-400">{order.errorCode}: {order.errorMessage}</p> : null}
        </div>
      ) : null}

      {/* Asset view */}
      {domain ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-line p-4">
              <p className="text-xs uppercase tracking-wide text-slate-400">{t("dmt.col.expires")}</p>
              <p className="mt-1 text-sm font-semibold text-white">{domain.expiresAt ? formatDate(new Date(domain.expiresAt), locale) : "—"}</p>
            </div>
            <div className="rounded-2xl border border-line p-4">
              <p className="text-xs uppercase tracking-wide text-slate-400">{t("dmt.col.price")}</p>
              <p className="mt-1 text-sm font-semibold text-white">{domain.salePriceUsdCents !== null ? `$${(domain.salePriceUsdCents / 100).toFixed(2)}` : "—"}</p>
            </div>
            <div className="rounded-2xl border border-line p-4">
              <p className="text-xs uppercase tracking-wide text-slate-400">{t("dmt.col.autoRenew")}</p>
              <p className="mt-1 text-sm font-semibold text-white">{domain.autoRenew ? "✓" : "—"}</p>
            </div>
          </div>

          {/* Renew */}
          {caps.has("renew") && isActive ? (
            <div className="rounded-2xl border border-line p-5">
              <h2 className="text-sm font-semibold text-white">{t("dmt.renewTitle")}</h2>
              <div className="mt-3 flex items-end gap-2">
                <div>
                  <Label htmlFor="renew-years">{t("dmt.years")}</Label>
                  <select id="renew-years" value={renewYears} onChange={(e) => setRenewYears(Number(e.target.value))} className="mt-1 block h-10 w-32 rounded-lg border border-line-strong bg-soft px-3 text-sm text-white">
                    {[1, 2, 3, 5].map((y) => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
                <Button onClick={renew} disabled={busy !== null}>
                  {busy === "renew" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {t("dmt.renew")}
                </Button>
              </div>
            </div>
          ) : null}

          {/* Nameservers */}
          {caps.has("nameservers") && isActive ? (
            <div className="rounded-2xl border border-line p-5">
              <h2 className="text-sm font-semibold text-white">{t("dmt.nameservers")}</h2>
              <Input value={ns} onChange={(e) => setNs(e.target.value)} dir="ltr" className="mt-3 font-mono" placeholder="ns1.example.com, ns2.example.com" />
              <Button size="sm" variant="outline" className="mt-3" onClick={saveNs} disabled={busy !== null}>
                {busy === "ns" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {t("dmt.nameserversSave")}
              </Button>
            </div>
          ) : null}

          {/* Auto-renew toggle — enabling is refused by the server until a
              customer financing mechanism exists (registrar-side auto-renew
              would bill the PLATFORM's own payment method). */}
          {caps.has("autoRenew") && isActive ? (
            <div className="rounded-2xl border border-line p-5">
              <h2 className="text-sm font-semibold text-white">{t("dmt.autoRenewLabel")}</h2>
              <div className="mt-2 flex items-center gap-3">
                <Button size="sm" variant="outline" onClick={toggleAutoRenew} disabled={busy !== null || domain.autoRenew}>
                  {busy === "autorenew" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {domain.autoRenew ? "ON" : "OFF"}
                </Button>
                <p className="text-xs text-slate-500">{t("dmt.autoRenewUnavailable")}</p>
              </div>
            </div>
          ) : null}

          {/* Contact verification (clientHold risk) */}
          {caps.has("contactVerification") && isActive ? (
            <div className="rounded-2xl border border-line p-5">
              <h2 className="text-sm font-semibold text-white">{t("dmt.contactVerification")}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <Button size="sm" variant="outline" onClick={checkContactVerification} disabled={busy !== null}>
                  {busy === "contact-verification" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {t("dmt.contactVerificationCheck")}
                </Button>
                {contactVerification ? (
                  contactVerification.verified === true ? (
                    <Badge tone="PAID">{t("dmt.contactVerified")}</Badge>
                  ) : contactVerification.verified === false ? (
                    <span className="text-xs text-red-300">
                      {t("dmt.contactUnverified")}{contactVerification.verifyBy ? ` · ${t("dmt.contactVerifyBy")}: ${contactVerification.verifyBy.slice(0, 10)}` : ""}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">{contactVerification.note ?? "—"}</span>
                  )
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Attach / detach */}
          {isActive ? (
            <div className="rounded-2xl border border-line p-5">
              <h2 className="text-sm font-semibold text-white">{t("dmt.attach")}</h2>
              {domain.siteDomains.length > 0 ? (
                <div className="mt-3 space-y-2">
                  {domain.siteDomains.map((sd) => (
                    <div key={sd.id} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-soft/50 px-4 py-2.5 text-sm">
                      <span className="text-slate-300">{sd.domain} → {sd.siteId.slice(0, 8)}… <Badge tone="PAID">{sd.status}</Badge></span>
                      <Button size="sm" variant="ghost" onClick={() => attach(null)} disabled={busy !== null}>{t("dmt.detach")}</Button>
                    </div>
                  ))}
                </div>
              ) : data.sites.length > 0 ? (
                <div className="mt-3 flex items-end gap-2">
                  <div className="flex-1">
                    <Label htmlFor="attach-site">{t("dmt.attach")}</Label>
                    <select id="attach-site" value={attachSite} onChange={(e) => setAttachSite(e.target.value)} className="mt-1 block h-10 w-full rounded-lg border border-line-strong bg-soft px-3 text-sm text-white">
                      <option value="">—</option>
                      {data.sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <Button size="sm" disabled={!attachSite || busy !== null} onClick={() => attach(attachSite)}>{t("dmt.attach")}</Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}

      {/* History */}
      <div className="rounded-2xl border border-line p-5">
        <h2 className="text-sm font-semibold text-white">{t("dmt.events")}</h2>
        <ul className="mt-3 space-y-2">
          {data.events.length === 0 ? <li className="text-xs text-slate-500">—</li> : null}
          {data.events.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-2 text-xs">
              <span className="font-mono text-slate-300">{e.type}</span>
              <span className="text-slate-500">{e.createdAt.slice(0, 19).replace("T", " ")}{e.actorRole ? ` · ${e.actorRole}` : ""}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
