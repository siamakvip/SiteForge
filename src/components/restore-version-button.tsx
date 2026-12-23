"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Undo2 } from "lucide-react";

export function RestoreVersionButton({
  siteId,
  versionNo,
  label,
  confirmText,
  successText,
  errorText,
  lockText,
}: {
  siteId: string;
  versionNo: number;
  label: string;
  confirmText: string;
  successText: string;
  errorText: string;
  lockText?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function restore() {
    if (!window.confirm(confirmText)) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/sites/${siteId}/versions/${versionNo}/restore`, {
        method: "POST",
      });
      if (res.ok) {
        setFeedback(successText);
        router.refresh();
      } else {
        // Spec version lock (Phase 2): a PENDING ChangePlan must be decided
        // first — restoring now would give the plan the wrong baseline.
        const data = (await res.json().catch(() => ({}))) as { code?: string };
        setFeedback(data.code === "PENDING_PLAN_LOCK" && lockText ? lockText : errorText);
      }
    } catch {
      setFeedback(errorText);
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={restore}
        disabled={busy}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white/[0.02] px-3 text-xs text-slate-200 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Undo2 className="h-3.5 w-3.5" />}
        {label}
      </button>
      {feedback && !busy ? <span className="text-[11px] text-slate-400">{feedback}</span> : null}
    </span>
  );
}
