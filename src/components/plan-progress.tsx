"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, Check, Loader2, Trash2, X } from "lucide-react";
import { makeT } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Phase = { key: string; label: string; status: string };
type PlanJobState = {
  status: string;
  phases: Phase[];
  result?: { error?: string; message?: string } | null;
} | null;

/**
 * Live progress for a PLAN job (plan generation). Same visual language as
 * BuildingProgress: animated orb + phase checklist, polling
 * GET /api/sites/[id]/plan-job every 1.5s. DONE → redirect to the plan page;
 * FAILED → friendly bilingual message (quota / invalid AI output / generic)
 * with Retry and Cancel actions. Never renders raw server error strings.
 */
export function PlanProgress({
  siteId,
  locale,
  planPath,
  cancelShellPath,
  hasSpec,
}: {
  siteId: string;
  locale: string;
  planPath: string;
  /** Where "Cancel" navigates after deleting the shell site (the wizard). */
  cancelShellPath: string;
  /** True when the site already has a spec (regenerate) — Cancel then just goes back. */
  hasSpec: boolean;
}) {
  const t = makeT(locale);
  const router = useRouter();
  const [job, setJob] = useState<PlanJobState>(null);
  const [loading, setLoading] = useState(true);
  const [connError, setConnError] = useState(false);
  const [acting, setActing] = useState<"retry" | "cancel" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quotaHit, setQuotaHit] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const redirectedRef = useRef(false);

  const poll = useCallback(async () => {
    try {
      const res = await fetch(`/api/sites/${siteId}/plan-job`);
      const data = (await res.json().catch(() => null)) as { job: PlanJobState } | null;
      if (!res.ok || !data) {
        setConnError(true);
        return;
      }
      setConnError(false);
      setJob(data.job);
    } catch {
      setConnError(true);
    } finally {
      setLoading(false);
    }
  }, [siteId]);

  useEffect(() => {
    void poll();
    const id = setInterval(() => {
      if (!redirectedRef.current) void poll();
    }, 1500);
    return () => clearInterval(id);
  }, [poll]);

  // Redirect to the plan page once the job is DONE (small delay for the checkmark).
  useEffect(() => {
    if (job?.status === "DONE" && !redirectedRef.current) {
      redirectedRef.current = true;
      const to = setTimeout(() => router.push(planPath), 900);
      return () => clearTimeout(to);
    }
  }, [job?.status, router, planPath]);

  async function retry() {
    setActing("retry");
    setError(null);
    setQuotaHit(false);
    try {
      const res = await fetch(`/api/sites/${siteId}/plan-job`, { method: "POST" });
      const data = (await res.json().catch(() => null)) as { jobId?: string } | null;
      if (res.status === 402) {
        setQuotaHit(true);
        setError(t("planjob.quotaFailed"));
        return;
      }
      if (!res.ok || !data?.jobId) {
        setError(t("auth.err.generic"));
        return;
      }
      // Fresh job enqueued — reset and let polling pick it up.
      redirectedRef.current = false;
      setError(null);
      setConnError(false);
      setJob(null);
      setLoading(true);
      void poll();
    } catch {
      setError(t("auth.err.generic"));
    } finally {
      setActing(null);
    }
  }

  async function cancelShell() {
    setActing("cancel");
    setConfirmCancel(false);
    setError(null);
    try {
      const res = await fetch(`/api/sites/${siteId}`, { method: "DELETE" });
      if (res.ok) {
        router.push(cancelShellPath);
        router.refresh();
      } else {
        setError(t("auth.err.generic"));
        setActing(null);
      }
    } catch {
      setError(t("auth.err.generic"));
      setActing(null);
    }
  }

  const failed = job?.status === "FAILED" || (job === null && !loading);
  const done = job?.status === "DONE";
  const failedCode = job?.result?.error;

  return (
    <div className="mx-auto max-w-xl">
      {/* Animated gradient orb */}
      <div className="relative mx-auto grid h-40 w-40 place-items-center">
        <div
          className={cn("absolute inset-0 rounded-full blur-2xl", !done && !failed ? "animate-pulse-dot" : "")}
          style={{
            background: failed
              ? "radial-gradient(circle, rgba(239,68,68,0.5), transparent 65%)"
              : done
                ? "radial-gradient(circle, rgba(52,211,153,0.5), transparent 65%)"
                : "radial-gradient(circle, rgba(99,102,241,0.5), transparent 65%)",
          }}
          aria-hidden="true"
        />
        <div
          className="animate-float relative grid h-24 w-24 place-items-center rounded-full"
          style={{
            background: failed
              ? "linear-gradient(135deg,#EF4444,#B91C1C)"
              : done
                ? "linear-gradient(135deg,#34D399,#059669)"
                : "linear-gradient(135deg,#6366F1,#22D3EE)",
          }}
          aria-hidden="true"
        >
          {done ? (
            <Check className="h-10 w-10 text-white" />
          ) : failed ? (
            <AlertTriangle className="h-10 w-10 text-white" />
          ) : (
            <Loader2 className="h-10 w-10 animate-spin text-white" />
          )}
        </div>
      </div>

      <div className="mt-8 text-center">
        <h1 className="text-2xl font-bold text-white">
          {done ? t("planjob.done") : failed ? t("planjob.failedTitle") : t("planjob.title")}
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          {done ? t("planjob.redirecting") : failed ? t("planjob.failedDesc") : t("planjob.subtitle")}
        </p>
      </div>

      {/* Phase checklist */}
      <div className="mt-8 space-y-2.5">
        {loading && !job ? (
          <p className="text-center text-sm text-slate-500">{t("common.loading")}</p>
        ) : null}
        {(job?.phases ?? []).map((p) => {
          const label = t(`planjob.phase.${p.key}` as never);
          return (
            <div
              key={p.key}
              className="flex items-center gap-3 rounded-xl border px-4 py-3.5"
              style={{
                borderColor:
                  p.status === "RUNNING"
                    ? "rgba(99,102,241,0.5)"
                    : p.status === "DONE"
                      ? "rgba(52,211,153,0.35)"
                      : "rgba(255,255,255,0.08)",
                background: p.status === "RUNNING" ? "rgba(99,102,241,0.07)" : "rgba(255,255,255,0.02)",
              }}
            >
              {p.status === "DONE" ? (
                <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-500/20 text-emerald-300">
                  <Check className="h-3.5 w-3.5" />
                </span>
              ) : p.status === "RUNNING" ? (
                <Loader2 className="h-6 w-6 animate-spin text-indigo-300" />
              ) : failed && p.status !== "DONE" ? (
                <span className="grid h-6 w-6 place-items-center rounded-full bg-red-500/15 text-red-300">·</span>
              ) : (
                <span className="grid h-6 w-6 place-items-center rounded-full border border-line text-slate-600">·</span>
              )}
              <span className={cn("text-sm", p.status === "DONE" ? "text-slate-200" : p.status === "RUNNING" ? "font-medium text-white" : "text-slate-500")}>
                {label === `planjob.phase.${p.key}` ? p.label : label}
              </span>
            </div>
          );
        })}
      </div>

      {connError && !failed ? (
        <p className="mt-4 text-center text-xs text-amber-300/90">{t("planjob.pollError")}</p>
      ) : null}

      {failed ? (
        <div className="mt-6 space-y-4">
          {failedCode === "QUOTA_EXCEEDED" ? (
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
              {t("planjob.quotaFailed")}{" "}
              <Link href="/dashboard/billing" className="font-semibold text-indigo-300 underline">
                {t("quota.upgradeNow")}
              </Link>
            </div>
          ) : failedCode === "AI_PROVIDER_FAILED" ? (
            <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {t("planjob.aiProviderFailed")}
            </div>
          ) : failedCode === "AI_OUTPUT_INVALID" ? (
            <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {t("planjob.aiInvalid")}
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
              {quotaHit ? (
                <Link href="/dashboard/billing" className="ms-2 font-semibold text-indigo-300 underline">
                  {t("quota.upgradeNow")}
                </Link>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button onClick={() => void retry()} disabled={acting !== null}>
              {acting === "retry" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {t("planjob.retry")}
            </Button>
            {hasSpec ? (
              <Button variant="outline" onClick={() => router.push(planPath)} disabled={acting !== null}>
                {t("planjob.backToPlan")}
              </Button>
            ) : (
              <Button variant="ghost" onClick={() => setConfirmCancel(true)} disabled={acting !== null}>
                <Trash2 className="h-4 w-4" />
                {t("planjob.cancelShell")}
              </Button>
            )}
          </div>
          <p className="text-center text-xs text-slate-500">
            {hasSpec ? t("planjob.regenerateNote") : t("planjob.shellKeptNote")}
          </p>
        </div>
      ) : null}
      {done ? (
        <p className="mt-4 text-center text-xs text-slate-500">{t("planjob.autoRedirect")}</p>
      ) : null}

      {/* Confirm cancel (deletes the draft shell site) */}
      {confirmCancel ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <h2 className="text-base font-semibold text-white">{t("planjob.cancelShell")}</h2>
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                aria-label={t("common.close")}
                className="grid h-8 w-8 place-items-center rounded-lg border border-line text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-400">{t("planjob.cancelShellConfirm")}</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmCancel(false)} disabled={acting !== null}>
                {t("common.cancel")}
              </Button>
              <Button variant="danger" onClick={() => void cancelShell()} disabled={acting !== null}>
                {acting === "cancel" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                {t("common.confirm")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
