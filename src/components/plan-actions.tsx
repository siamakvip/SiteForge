"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Hammer, Loader2, RefreshCw, Trash2, X } from "lucide-react";
import { makeT } from "@/i18n/client";
import { Button } from "@/components/ui/button";

export function PlanActions({
  siteId,
  locale,
  accentReady,
}: {
  siteId: string;
  locale: string;
  accentReady: boolean;
}) {
  const t = makeT(locale);
  const router = useRouter();
  const [busy, setBusy] = useState<"build" | "regen" | "cancel" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quotaHit, setQuotaHit] = useState(false);
  const [confirm, setConfirm] = useState<"regen" | "cancel" | null>(null);

  async function build() {
    setBusy("build");
    setError(null);
    try {
      const res = await fetch(`/api/sites/${siteId}/build`, { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { jobId?: string; code?: string; error?: string };
      if (res.status === 402) {
        setQuotaHit(true);
        setError(t("quota.exhausted"));
        return;
      }
      if (!res.ok) {
        setError(data.error ?? t("auth.err.generic"));
        return;
      }
      router.push(`/dashboard/sites/${siteId}/building`);
    } finally {
      setBusy(null);
    }
  }

  async function regenerate() {
    setBusy("regen");
    setError(null);
    setConfirm(null);
    try {
      // Regeneration now runs as a PLAN job — redirect to the live progress
      // page; on failure the site keeps its content and the job is retryable.
      const res = await fetch(`/api/sites/${siteId}/plan-job`, { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { jobId?: string; code?: string; error?: string };
      if (res.status === 402) {
        setQuotaHit(true);
        setError(t("quota.exhausted"));
        return;
      }
      if (!res.ok || !data.jobId) {
        setError(data.error ?? t("auth.err.generic"));
        return;
      }
      router.push(`/dashboard/sites/${siteId}/planning`);
    } catch {
      setError(t("auth.err.generic"));
    } finally {
      setBusy(null);
    }
  }

  async function cancel() {
    setBusy("cancel");
    setConfirm(null);
    try {
      const res = await fetch(`/api/sites/${siteId}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/dashboard/sites");
        router.refresh();
      } else {
        setError(t("auth.err.generic"));
        setBusy(null);
      }
    } catch {
      setError(t("auth.err.generic"));
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="lg" onClick={build} disabled={busy !== null || !accentReady}>
        {busy === "build" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Hammer className="h-4 w-4" />}
        {busy === "build" ? t("build.starting") : t("plan.build")}
      </Button>
      <Button size="lg" variant="outline" onClick={() => setConfirm("regen")} disabled={busy !== null}>
        {busy === "regen" ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        {t("plan.regenerate")}
      </Button>
      <Button size="lg" variant="ghost" onClick={() => setConfirm("cancel")} disabled={busy !== null}>
        <Trash2 className="h-4 w-4" />
        {t("plan.cancel")}
      </Button>

      {error ? (
        <p className="w-full rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
          {quotaHit ? (
            <a href="/dashboard/billing" className="ms-2 font-semibold text-indigo-300 underline">
              {t("quota.upgradeNow")}
            </a>
          ) : null}
        </p>
      ) : null}

      {/* Confirm dialogs */}
      {confirm ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <h2 className="text-base font-semibold text-white">
                {confirm === "regen" ? t("plan.regenerate") : t("plan.cancel")}
              </h2>
              <button
                type="button"
                onClick={() => setConfirm(null)}
                aria-label={t("common.close")}
                className="grid h-8 w-8 place-items-center rounded-lg border border-line text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-400">
              {confirm === "regen" ? t("plan.regenerateConfirm") : t("plan.cancelConfirm")}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirm(null)} disabled={busy !== null}>
                {t("common.cancel")}
              </Button>
              <Button
                variant={confirm === "cancel" ? "danger" : "primary"}
                onClick={confirm === "regen" ? regenerate : cancel}
                disabled={busy !== null}
              >
                {busy !== null ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {t("common.confirm")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
