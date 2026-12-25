"use client";

// Admin abuse-queue UI: list + triage. Server actions are the API routes
// (GET/PATCH /api/admin/reports); this component is intentionally dumb.

import { useState } from "react";
import { CheckCircle2, Loader2, ShieldOff } from "lucide-react";
import { useToast } from "@/components/ui/toast";

export type ReportRowUI = {
  id: string;
  url: string;
  email: string | null;
  details: string;
  status: string; // OPEN | REVIEWED
  action: string | null; // "unpublished" | "dismissed"
  createdAt: string;
};

export function AdminReports({ reports: initial }: { reports: ReportRowUI[] }) {
  const { toast } = useToast();
  const [reports, setReports] = useState<ReportRowUI[]>(initial);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function act(row: ReportRowUI, action: "unpublish" | "dismiss") {
    setBusyId(row.id);
    try {
      const res = await fetch("/api/admin/reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, action }),
      });
      const json = (await res.json().catch(() => null)) as { success?: boolean; unpublished?: boolean; error?: string } | null;
      if (res.ok && json?.success) {
        setReports((prev) =>
          prev.map((r) =>
            r.id === row.id
              ? { ...r, status: "REVIEWED", action: action === "unpublish" ? "unpublished" : "dismissed" }
              : r
          )
        );
        toast({
          title: "Done",
          description: action === "unpublish" ? "Site unpublished and report closed." : "Report dismissed.",
          variant: "success",
        });
      } else {
        toast({ title: "Error", description: json?.error ?? `HTTP ${res.status}`, variant: "error" });
      }
    } catch {
      toast({ title: "Error", description: "Request failed.", variant: "error" });
    } finally {
      setBusyId(null);
    }
  }

  if (reports.length === 0) {
    return (
      <p className="rounded-2xl border border-line bg-surface/60 px-5 py-10 text-center text-sm text-slate-400">
        No reports — public hosting is clean so far.
      </p>
    );
  }

  const open = reports.filter((r) => r.status === "OPEN");
  const reviewed = reports.filter((r) => r.status !== "OPEN");

  return (
    <div className="space-y-6">
      {open.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-white">Open ({open.length})</h2>
          {open.map((r) => (
            <ReportCard key={r.id} row={r} busy={busyId === r.id} onAct={act} />
          ))}
        </section>
      ) : null}

      {reviewed.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-400">Reviewed ({reviewed.length})</h2>
          {reviewed.map((r) => (
            <ReportCard key={r.id} row={r} busy={busyId === r.id} onAct={act} reviewed />
          ))}
        </section>
      ) : null}
    </div>
  );
}

function ReportCard({
  row,
  busy,
  reviewed,
  onAct,
}: {
  row: ReportRowUI;
  busy: boolean;
  reviewed?: boolean;
  onAct: (row: ReportRowUI, action: "unpublish" | "dismiss") => void;
}) {
  return (
    <article className="rounded-2xl border border-line bg-surface/60 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-mono text-sm text-indigo-200" dir="ltr">{row.url}</p>
          <p className="mt-1 text-xs text-slate-500">
            {new Date(row.createdAt).toLocaleString("en-US")} {row.email ? `· ${row.email}` : ""}
          </p>
        </div>
        {!reviewed ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => onAct(row, "unpublish")}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-500/80 px-3 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldOff className="h-3.5 w-3.5" />}
              Unpublish site
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onAct(row, "dismiss")}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs text-slate-300 hover:bg-white/[0.06] disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Dismiss
            </button>
          </div>
        ) : (
          <span className="rounded-full border border-line bg-white/5 px-2.5 py-0.5 text-[11px] text-slate-400">
            {row.action ?? "reviewed"}
          </span>
        )}
      </div>
      <p className="mt-3 border-t border-line pt-3 text-sm leading-relaxed text-slate-300">{row.details}</p>
    </article>
  );
}
