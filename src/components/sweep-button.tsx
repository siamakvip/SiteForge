"use client";

// Admin lever for the Phase 3 queue: run the orphan-job sweep on demand from
// the health page (also reachable via POST /api/admin/jobs/sweep — see
// docs/RUNBOOK.md).

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";

export default function SweepButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function sweep() {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/jobs/sweep", { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as {
        sweep?: { scanned: number; retried: number; failed: number };
      };
      if (res.ok && data.sweep) {
        setFeedback(
          `Scanned ${data.sweep.scanned} running · requeued ${data.sweep.retried} · failed ${data.sweep.failed}`
        );
        router.refresh();
      } else {
        setFeedback("Sweep failed — check the server log.");
      }
    } catch {
      setFeedback("Sweep failed — check the server log.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      {feedback && <span className="text-xs text-slate-400">{feedback}</span>}
      <button
        type="button"
        onClick={sweep}
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/60 px-3 py-1.5 text-xs font-medium text-white hover:bg-surface disabled:opacity-50"
      >
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
        Run orphan sweep
      </button>
    </div>
  );
}
