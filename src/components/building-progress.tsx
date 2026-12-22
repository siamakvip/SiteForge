"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Loader2 } from "lucide-react";
import { makeT } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Phase = { key: string; label: string; status: string };
type JobState = {
  status: string;
  phases: Phase[];
  result?: Record<string, unknown> | null;
} | null;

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
  const [job, setJob] = useState<JobState>(null);
  const [loading, setLoading] = useState(true);
  const [connError, setConnError] = useState(false);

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
    } catch {
      setConnError(true);
    } finally {
      setLoading(false);
    }
  }, [siteId, router, previewPath]);

  useEffect(() => {
    void poll();
    const id = setInterval(() => {
      void poll();
    }, 1500);
    return () => clearInterval(id);
  }, [poll]);

  const failed = job?.status === "FAILED";
  const done = job?.status === "DONE";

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
          {done ? t("build.redirecting") : failed ? t("build.failedDesc") : t("build.subtitle")}
        </p>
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
              {p.label}
            </span>
          </div>
        ))}
      </div>

      {failed ? (
        <div className="mt-6 flex justify-center">
          <Button onClick={() => router.refresh()}>
            {t("build.retry")}
          </Button>
        </div>
      ) : null}
      {done ? (
        <p className="mt-4 text-center text-xs text-slate-500">{t("build.autoRedirect")}</p>
      ) : null}
    </div>
  );
}
