"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, ChevronDown, Flag, Loader2, Terminal } from "lucide-react";
import { makeT, type TranslationKey } from "@/i18n/client";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Phase = { key: string; label: string; status: string };
type LogEntry = { ts: string; phase: string; msg: string };
type JobState = {
  id?: string;
  status: string;
  phases: Phase[];
  result?: Record<string, unknown> | null;
  log?: LogEntry[] | null;
} | null;

/** Map a failed job's error code to a user-safe i18n message. */
function friendlyError(code: string | undefined): TranslationKey | null {
  switch (code) {
    case "QUOTA_EXCEEDED":
      return "build.errQuota";
    case "AI_OUTPUT_INVALID":
      return "build.errAiInvalid";
    case "AI_PROVIDER_FAILED":
      return "build.errAiProvider";
    case "SITE_HAS_NO_SPEC":
      return "build.errNoSpec";
    case "BUILD_IN_PROGRESS":
      return "build.errInProgress";
    default:
      return null;
  }
}

export function BuildingProgress({
  siteId,
  locale,
  previewPath,
}: {
  siteId: string;
  locale: string;
  previewPath: string;
}) {
  const t = makeT(locale);
  const router = useRouter();
  const { toast } = useToast();
  const [job, setJob] = useState<JobState>(null);
  const [loading, setLoading] = useState(true);
  const [connError, setConnError] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [reported, setReported] = useState(false);
  const [reporting, setReporting] = useState(false);
  const pollingRef = useRef<number | null>(null);

  const poll = useCallback(async () => {
    try {
      const res = await fetch(`/api/sites/${siteId}/job`);
      const data = (await res.json().catch(() => null)) as { job: JobState } | null;
      if (!res.ok || !data) {
        setConnError(true);
        return;
      }
      setConnError(false);
      setJob(data.job);
      if (data.job?.status === "DONE") {
        // tiny delay so the user sees the final checkmark
        setTimeout(() => router.push(previewPath), 900);
      }
      if (data.job?.status === "FAILED") {
        // open the log so the failure is self-explanatory
        setLogOpen(true);
        if (pollingRef.current) {
          window.clearInterval(pollingRef.current);
          pollingRef.current = null;
        }
      }
    } catch {
      setConnError(true);
    } finally {
      setLoading(false);
    }
  }, [siteId, router, previewPath]);

  useEffect(() => {
    void poll();
    const id = window.setInterval(() => {
      void poll();
    }, 1500);
    pollingRef.current = id;
    return () => window.clearInterval(id);
  }, [poll]);

  const failed = job?.status === "FAILED";
  const done = job?.status === "DONE";

  // Real retry: create a new build job (the old one stays FAILED for the log).
  async function retry() {
    if (retrying) return;
    setRetrying(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/build`, { method: "POST" });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { code?: string } | null;
        const key = data?.code === "QUOTA_EXCEEDED"
          ? "build.errQuota"
          : data?.code === "AI_OUTPUT_INVALID"
            ? "build.errAiInvalid"
            : data?.code === "BUILD_IN_PROGRESS"
              ? "build.errInProgress"
              : null;
        toast({
          title: t("common.error"),
          description: key ? t(key) : t("build.failedDesc"),
          variant: "error",
        });
        return;
      }
      setLogOpen(false);
      setLoading(true);
      setJob(null);
      void poll();
      if (pollingRef.current) window.clearInterval(pollingRef.current);
      const id = window.setInterval(() => void poll(), 1500);
      pollingRef.current = id;
    } finally {
      setRetrying(false);
    }
  }

  // Attach the failed job's context (error + log) to a support ticket.
  async function report() {
    if (reported || reporting) return;
    setReporting(true);
    try {
      const res = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteId,
          buildJobId: job?.id,
        }),
      });
      if (res.ok) {
        setReported(true);
        toast({ title: t("common.success"), description: t("build.reported"), variant: "success" });
      } else {
        toast({ title: t("common.error"), description: t("build.reportError"), variant: "error" });
      }
    } catch {
      toast({ title: t("common.error"), description: t("build.reportError"), variant: "error" });
    } finally {
      setReporting(false);
    }
  }

  const errorCode =
    typeof job?.result?.code === "string" ? job.result.code : undefined;
  const errorMessage =
    typeof job?.result?.error === "string" ? job.result.error : undefined;
  const friendly = friendlyError(errorCode);
  const logEntries = job?.log ?? [];

  return (
    <div className="mx-auto max-w-xl">
      {/* Animated gradient orb */}
      <div className="relative mx-auto grid h-40 w-40 place-items-center">
        <div
          className={cn(
            "absolute inset-0 rounded-full blur-2xl",
            !done && !failed ? "animate-pulse-dot" : ""
          )}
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
          {done ? t("build.done") : failed ? t("build.failedTitle") : t("build.title")}
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          {done
            ? t("build.redirecting")
            : failed
              ? (friendly ? t(friendly) : t("build.failedDesc"))
              : t("build.subtitle")}
        </p>
        {failed && !friendly && errorMessage ? (
          <p className="mt-1.5 font-mono text-xs text-amber-300/80">{errorMessage}</p>
        ) : null}
        {failed && errorCode === "QUOTA_EXCEEDED" ? (
          <div className="mt-4">
            <Button onClick={() => router.push("/dashboard/billing")}>
              {t("quota.upgradeNow")}
            </Button>
          </div>
        ) : null}
      </div>

      {/* Phase checklist */}
      <div className="mt-8 space-y-2.5">
        {loading && !job ? (
          <p className="text-center text-sm text-slate-500">{t("common.loading")}</p>
        ) : null}
        {connError && !failed ? (
          <p className="text-center text-xs text-amber-300/90">{t("build.pollError")}</p>
        ) : null}
        {(job?.phases ?? []).map((p) => (
          <div
            key={p.key}
            className="flex items-center gap-3 rounded-xl border px-4 py-3.5"
            style={{
              borderColor:
                p.status === "RUNNING"
                  ? "rgba(99,102,241,0.5)"
                  : p.status === "DONE"
                    ? "rgba(52,211,153,0.35)"
                    : p.status === "FAILED"
                      ? "rgba(239,68,68,0.5)"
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
            ) : p.status === "FAILED" ? (
              <span className="grid h-6 w-6 place-items-center rounded-full bg-red-500/20 text-red-300">
                <AlertTriangle className="h-3.5 w-3.5" />
              </span>
            ) : failed && p.status !== "DONE" ? (
              <span className="grid h-6 w-6 place-items-center rounded-full bg-red-500/15 text-red-300">·</span>
            ) : (
              <span className="grid h-6 w-6 place-items-center rounded-full border border-line text-slate-600">·</span>
            )}
            <span className={cn("text-sm", p.status === "DONE" ? "text-slate-200" : p.status === "RUNNING" ? "font-medium text-white" : p.status === "FAILED" ? "font-medium text-red-300" : "text-slate-500")}>
              {p.label}
            </span>
          </div>
        ))}
      </div>

      {/* Collapsible technical log */}
      {logEntries.length > 0 ? (
        <div className="mt-5 overflow-hidden rounded-xl border border-line bg-white/[0.02]">
          <button
            type="button"
            onClick={() => setLogOpen((v) => !v)}
            aria-expanded={logOpen}
            className="flex w-full items-center justify-between px-4 py-3 text-sm text-slate-400 transition-colors hover:text-white"
          >
            <span className="inline-flex items-center gap-2">
              <Terminal className="h-4 w-4" />
              {t("build.logTitle")}
            </span>
            <span className="inline-flex items-center gap-2 text-xs text-slate-500">
              {logOpen ? t("build.logHide") : t("build.logShow")}
              <ChevronDown className={cn("h-4 w-4 transition-transform", logOpen && "rotate-180")} />
            </span>
          </button>
          {logOpen ? (
            <div className="max-h-56 overflow-y-auto border-t border-line px-4 py-3 font-mono text-xs leading-relaxed text-slate-400">
              {logEntries.map((entry, i) => (
                <p key={i} className="whitespace-pre-wrap">
                  <span className="text-slate-600">
                    {new Date(entry.ts).toLocaleTimeString(locale === "fa" ? "fa-IR" : "en-GB")}
                  </span>{" "}
                  <span className="text-indigo-300/80">[{entry.phase}]</span> {entry.msg}
                </p>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {failed ? (
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button onClick={() => void retry()} disabled={retrying}>
            {retrying ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {retrying ? t("build.starting") : t("build.retry")}
          </Button>
          <Button
            variant="outline"
            onClick={() => void report()}
            disabled={reported || reporting}
          >
            {reporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Flag className="h-4 w-4" />}
            {reported ? t("build.reported") : t("build.report")}
          </Button>
        </div>
      ) : null}
      {done ? (
        <p className="mt-4 text-center text-xs text-slate-500">{t("build.autoRedirect")}</p>
      ) : null}
    </div>
  );
}
