"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, RefreshCw, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type UpdateStep = { name: string; status: string };
type UpdateJob = {
  status: "QUEUED" | "RUNNING" | "DONE" | "FAILED";
  startedAt: string | null;
  finishedAt: string | null;
  error: string | null;
  steps: UpdateStep[];
};
type UpdateStatus = {
  currentCommit: string | null;
  remoteCommit: string | null;
  upToDate: boolean | null;
  fetchError: string | null;
  job: UpdateJob | null;
};

const stepTone: Record<string, string> = {
  PENDING: "text-slate-500",
  RUNNING: "text-amber-300",
  DONE: "text-emerald-300",
  FAILED: "text-red-300",
  SKIPPED: "text-slate-600",
};

export function SystemUpdatePanel() {
  const [status, setStatus] = useState<UpdateStatus | null>(null);
  const [job, setJob] = useState<UpdateJob | null>(null);
  const [logLines, setLogLines] = useState<string[]>([]);
  const [checking, setChecking] = useState(false);
  const [statusError, setStatusError] = useState(false);
  const [starting, setStarting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const logBoxRef = useRef<HTMLDivElement | null>(null);

  const active = job?.status === "QUEUED" || job?.status === "RUNNING";

  const loadStatus = useCallback(async () => {
    setChecking(true);
    setStatusError(false);
    try {
      const res = await fetch("/api/admin/system/update");
      const data = (await res.json().catch(() => null)) as UpdateStatus | null;
      if (res.ok && data) {
        setStatus(data);
        setJob(data.job);
      } else {
        setStatusError(true);
      }
    } catch {
      setStatusError(true);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  // Poll the log endpoint while a job is queued/running, plus one final fetch.
  useEffect(() => {
    if (!active) return;
    let stop = false;
    const tick = async () => {
      try {
        const res = await fetch("/api/admin/system/update/log");
        const data = (await res.json().catch(() => null)) as { job: UpdateJob | null; log: string[] } | null;
        if (res.ok && data && !stop) {
          setJob(data.job);
          setLogLines(data.log);
        }
      } catch {
        /* transient network errors are fine while polling */
      }
    };
    const id = window.setInterval(tick, 2000);
    void tick();
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, [active]);

  // Refetch status once when a running job finishes (shows final banner + commits).
  useEffect(() => {
    if (job && (job.status === "DONE" || job.status === "FAILED")) {
      void loadStatus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.status]);

  // Auto-scroll the terminal box.
  useEffect(() => {
    const el = logBoxRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [logLines]);

  async function startUpdate() {
    setConfirmOpen(false);
    setStarting(true);
    setActionError(null);
    try {
      const res = await fetch("/api/admin/system/update", { method: "POST" });
      if (res.ok) {
        setLogLines([]);
        const snap = await fetch("/api/admin/system/update/log");
        const data = (await snap.json().catch(() => null)) as { job: UpdateJob | null; log: string[] } | null;
        if (snap.ok && data) {
          setJob(data.job);
          setLogLines(data.log);
        }
      } else {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setActionError(data?.error ?? "Failed to start the update.");
      }
    } finally {
      setStarting(false);
    }
  }

  const statusBadge = (() => {
    if (!status) return <Badge>Loading…</Badge>;
    if (status.upToDate === true)
      return (
        <Badge tone="READY" className="border-emerald-400/25 bg-emerald-500/10 text-emerald-300">
          Up to date
        </Badge>
      );
    if (status.upToDate === false)
      return (
        <Badge tone="PAST_DUE" className="border-amber-400/25 bg-amber-500/10 text-amber-300">
          Update available
        </Badge>
      );
    return <Badge>Unknown</Badge>;
  })();

  return (
    <div className="space-y-6">
      {/* Status card */}
      <div className="rounded-2xl border border-line bg-surface/60 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-white">Deployment status</h2>
          {statusBadge}
        </div>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-white/[0.03] p-4">
            <dt className="text-xs text-slate-400">Current commit</dt>
            <dd className="mt-1 font-mono text-sm text-white">
              {status?.currentCommit ?? "—"}
            </dd>
          </div>
          <div className="rounded-xl border border-line bg-white/[0.03] p-4">
            <dt className="text-xs text-slate-400">Remote commit (origin/dev)</dt>
            <dd className="mt-1 font-mono text-sm text-white">
              {status?.remoteCommit ?? "—"}
              {status?.fetchError ? (
                <span className="ms-2 text-xs text-amber-300" title={status.fetchError}>
                  (fetch failed)
                </span>
              ) : null}
            </dd>
          </div>
        </dl>
        {status?.fetchError ? (
          <p className="mt-3 truncate font-mono text-xs text-amber-300/80">{status.fetchError}</p>
        ) : null}
        <div className="mt-5 flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => void loadStatus()} disabled={checking || active}>
            {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Check for updates
          </Button>
          <Button
            onClick={() => setConfirmOpen(true)}
            disabled={active || starting || status?.upToDate === null}
            title={active ? "An update is already running" : "Pull, rebuild and restart the app"}
          >
            {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Update now
          </Button>
        </div>
        {actionError ? (
          <p className="mt-3 text-sm text-red-300">{actionError}</p>
        ) : statusError && !status ? (
          <div className="mt-3 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-center">
            <p className="text-sm text-red-300">Could not load the update status. Please try again.</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void loadStatus()}>
              Retry
            </Button>
          </div>
        ) : null}
      </div>

      {/* Confirm dialog */}
      {confirmOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Confirm update">
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div>
                <h3 className="text-base font-semibold text-white">Start update now?</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  The updater will run <span className="font-mono text-slate-300">git pull --ff-only origin dev</span>,{" "}
                  <span className="font-mono text-slate-300">npm ci</span>, database sync and a full
                  rebuild. This takes several minutes and <strong className="text-white">the app restarts
                  when done</strong> — everyone is briefly disconnected. Do not make other changes
                  during the update.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => void startUpdate()}>Confirm update</Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Final state banner */}
      {job && job.status === "DONE" ? (
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4 text-sm text-emerald-200">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          Update finished. The app has been signaled to restart (tmp/restart.txt) — reload in a
          few seconds.
        </div>
      ) : null}
      {job && job.status === "FAILED" ? (
        <div className="rounded-2xl border border-red-400/25 bg-red-500/10 p-4 text-sm text-red-200">
          <div className="flex items-center gap-3">
            <XCircle className="h-5 w-5 shrink-0" />
            <span>Update failed{job.error ? `: ${job.error}` : "."}</span>
          </div>
          <p className="mt-2 ps-8 text-xs text-red-200/80">
            Check the log below. Common cause: local changes conflict with the pull — the
            deployment work tree must be clean.
          </p>
        </div>
      ) : null}

      {/* Steps */}
      {job ? (
        <div className="rounded-2xl border border-line bg-surface/60 p-6">
          <h2 className="text-base font-semibold text-white">Steps</h2>
          <ul className="mt-3 space-y-2">
            {job.steps.map((s) => (
              <li key={s.name} className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate font-mono text-slate-300">{s.name}</span>
                <span className={`shrink-0 font-medium ${stepTone[s.status] ?? "text-slate-400"}`}>
                  {s.status === "RUNNING" ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> {s.status}
                    </span>
                  ) : (
                    s.status
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Log viewer */}
      <div className="rounded-2xl border border-line bg-surface/60 p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-white">Live log</h2>
          {active ? (
            <span className="inline-flex items-center gap-2 text-xs text-amber-300">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> polling every 2s
            </span>
          ) : null}
        </div>
        <div
          ref={logBoxRef}
          className="scroll-slim mt-3 h-80 max-h-80 overflow-y-auto rounded-xl border border-line bg-black/80 p-4 font-mono text-xs leading-relaxed text-emerald-200/90"
          aria-live="polite"
          aria-label="Update log output"
        >
          {logLines.length === 0 ? (
            <p className="text-slate-500">No output yet. The log appears here once an update starts.</p>
          ) : (
            logLines.map((l, i) => (
              <p key={i} className="whitespace-pre-wrap break-words">
                {l}
              </p>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
