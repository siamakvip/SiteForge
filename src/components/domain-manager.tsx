"use client";

// Phase 4 (roadmap, acceptance 3): custom-domain management for the owner.
// Flow: add domain → we create a PENDING row + a TXT verification token →
// the owner creates   TXT _siteforge.<domain>   "sf-verify <token>"   at
// their DNS provider → "verify" runs a read-only DNS lookup → VERIFIED.
// SSL issuance for verified domains stays at the reverse-proxy layer
// (Plesk / Let's Encrypt) — see docs/RUNBOOK.md "Custom domains".

import { useState } from "react";
import { CheckCircle2, Loader2, Plus, RefreshCw, Trash2, XCircle } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { makeT, type TranslationKey } from "@/i18n/client";

export type DomainRowUI = {
  id: string;
  domain: string;
  status: string;
  verifiedAt: string | null;
  txtName: string;
  txtValue: string;
};

const ERROR_KEY: Record<string, TranslationKey> = {
  INVALID_DOMAIN: "dom.err.invalid",
  DOMAIN_TAKEN: "dom.err.taken",
  DOMAIN_LIMIT_REACHED: "dom.err.limit",
  SITE_NOT_FOUND: "dom.err.generic",
};

export function DomainManager({
  siteId,
  locale,
  initialDomains,
}: {
  siteId: string;
  locale: string;
  initialDomains: DomainRowUI[];
}) {
  const t = makeT(locale);
  const { toast } = useToast();
  const [domains, setDomains] = useState<DomainRowUI[]>(initialDomains);
  const [input, setInput] = useState("");
  const [adding, setAdding] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  function applyRow(row: DomainRowUI) {
    setDomains((prev) => {
      const i = prev.findIndex((d) => d.id === row.id);
      if (i === -1) return [...prev, row];
      const next = [...prev];
      next[i] = row;
      return next;
    });
  }

  async function add() {
    const domain = input.trim();
    if (!domain) return;
    setAdding(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/domains`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain }),
      });
      const json = (await res.json().catch(() => null)) as { domain?: DomainRowUI; code?: string } | null;
      if (res.ok && json?.domain) {
        applyRow(json.domain);
        setInput("");
        toast({ title: t("common.success"), description: t("dom.added"), variant: "success" });
      } else {
        const key = json?.code && ERROR_KEY[json.code] ? ERROR_KEY[json.code] : "dom.err.generic";
        toast({ title: t("common.error"), description: t(key), variant: "error" });
      }
    } catch {
      toast({ title: t("common.error"), description: t("dom.err.generic"), variant: "error" });
    } finally {
      setAdding(false);
    }
  }

  async function verify(row: DomainRowUI) {
    setVerifyingId(row.id);
    try {
      const res = await fetch(`/api/sites/${siteId}/domains/${row.id}/verify`, { method: "POST" });
      const json = (await res.json().catch(() => null)) as { domain?: DomainRowUI & { reason?: string }; code?: string } | null;
      if (res.ok && json?.domain) {
        applyRow(json.domain);
        toast({
          title: t("common.success"),
          description: t(json.domain.status === "VERIFIED" ? "dom.verified" : "dom.verifyFailed"),
          variant: json.domain.status === "VERIFIED" ? "success" : "error",
        });
      } else {
        toast({ title: t("common.error"), description: t("dom.err.generic"), variant: "error" });
      }
    } catch {
      toast({ title: t("common.error"), description: t("dom.err.generic"), variant: "error" });
    } finally {
      setVerifyingId(null);
    }
  }

  async function remove(row: DomainRowUI) {
    setRemovingId(row.id);
    try {
      const res = await fetch(`/api/sites/${siteId}/domains/${row.id}`, { method: "DELETE" });
      if (res.ok) {
        setDomains((prev) => prev.filter((d) => d.id !== row.id));
        toast({ title: t("common.success"), description: t("dom.removed"), variant: "success" });
      } else {
        toast({ title: t("common.error"), description: t("dom.err.generic"), variant: "error" });
      }
    } catch {
      toast({ title: t("common.error"), description: t("dom.err.generic"), variant: "error" });
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className="rounded-2xl border border-line bg-surface/60 p-5 sm:p-6">
      <h2 className="text-base font-semibold text-white">{t("dom.title")}</h2>
      <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-slate-400">{t("dom.desc")}</p>

      <div className="mt-4 flex gap-2">
        <input
          type="text"
          dir="ltr"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") add();
          }}
          placeholder={t("dom.placeholder")}
          className="h-10 flex-1 rounded-xl border border-line bg-white/[0.02] px-3 font-mono text-sm text-white placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-400/60"
        />
        <button
          type="button"
          disabled={adding || !input.trim()}
          onClick={add}
          className="btn-grad inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          {t("dom.add")}
        </button>
      </div>

      {domains.length === 0 ? (
        <p className="mt-5 text-xs text-slate-500">{t("dom.empty")}</p>
      ) : (
        <ul className="mt-5 space-y-4">
          {domains.map((d) => (
            <li key={d.id} className="rounded-xl border border-line bg-white/[0.02] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="truncate font-mono text-sm text-white" dir="ltr">{d.domain}</span>
                  {d.status === "VERIFIED" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> {t("dom.status.verified")}
                    </span>
                  ) : d.status === "PENDING" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                      {t("dom.status.pending")}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2.5 py-0.5 text-[11px] font-medium text-red-300">
                      <XCircle className="h-3 w-3" /> {t("dom.status.failed")}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  {d.status !== "VERIFIED" ? (
                    <button
                      type="button"
                      disabled={verifyingId === d.id}
                      onClick={() => verify(d)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 text-xs text-slate-200 hover:bg-white/[0.06] disabled:opacity-50"
                    >
                      {verifyingId === d.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                      {t("dom.verify")}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    disabled={removingId === d.id}
                    onClick={() => remove(d)}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-line text-slate-400 hover:bg-red-500/10 hover:text-red-300 disabled:opacity-50"
                    title={t("dom.remove")}
                  >
                    {removingId === d.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              {d.status !== "VERIFIED" ? (
                <div className="mt-3 space-y-1.5 border-t border-line pt-3">
                  <p className="text-xs leading-relaxed text-slate-400">{t("dom.txtHint")}</p>
                  <div className="flex flex-col gap-1 font-mono text-xs" dir="ltr">
                    <span className="text-indigo-200">Type: <span className="text-slate-300">TXT</span></span>
                    <span className="text-indigo-200">Name: <span className="text-slate-300">{d.txtName}</span></span>
                    <span className="break-all text-indigo-200">Value: <span className="text-slate-300">{d.txtValue}</span></span>
                  </div>
                </div>
              ) : (
                <p className="mt-3 border-t border-line pt-3 text-xs text-emerald-300/80">{t("dom.verifiedNote")}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
