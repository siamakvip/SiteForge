"use client";

// Phase 5 (advanced versioning): version history actions —
// rename (milestone label) + structural diff between two versions.

import { useCallback, useEffect, useRef, useState } from "react";
import { GitCompare, Loader2, Pencil, Undo2, X } from "lucide-react";
import { useRouter } from "next/navigation";

export type VersionRow = {
  versionNo: number;
  label: string | null;
  isCurrent: boolean;
};

const KIND_STYLE: Record<string, string> = {
  pageAdded: "text-emerald-300 border-emerald-400/30 bg-emerald-400/10",
  pageRemoved: "text-red-300 border-red-400/30 bg-red-400/10",
  sectionAdded: "text-emerald-300 border-emerald-400/30 bg-emerald-400/10",
  sectionRemoved: "text-red-300 border-red-400/30 bg-red-400/10",
  sectionChanged: "text-indigo-200 border-indigo-400/30 bg-indigo-400/10",
  sectionMoved: "text-cyan-200 border-cyan-400/30 bg-cyan-400/10",
  seoChanged: "text-amber-200 border-amber-400/30 bg-amber-400/10",
  brand: "text-fuchsia-200 border-fuchsia-400/30 bg-fuchsia-400/10",
  design: "text-fuchsia-200 border-fuchsia-400/30 bg-fuchsia-400/10",
  nav: "text-slate-200 border-line bg-white/[0.04]",
  footer: "text-slate-200 border-line bg-white/[0.04]",
  contentTypes: "text-slate-200 border-line bg-white/[0.04]",
};

export function VersionActions({
  siteId,
  versions,
  labels,
}: {
  siteId: string;
  versions: VersionRow[];
  labels: {
    current: string;
    rename: string;
    save: string;
    cancel: string;
    diff: string;
    diffFrom: string;
    diffTo: string;
    diffEmpty: string;
    diffFailed: string;
    loading: string;
    kind: Record<string, string>;
    restore: string;
    restoreConfirm: string;
    restored: string;
    restoreFailed: string;
    restoreLocked: string;
    preview: string;
  };
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState<number | null>(null);
  const [rows, setRows] = useState(versions);
  const [showDiff, setShowDiff] = useState(false);
  const [from, setFrom] = useState<number>(versions[Math.min(1, versions.length - 1)]?.versionNo ?? 1);
  const [to, setTo] = useState<number>(versions[0]?.versionNo ?? 1);
  const [diffLoading, setDiffLoading] = useState(false);
  const [diffError, setDiffError] = useState<string | null>(null);
  const [changes, setChanges] = useState<{ kind: string; path: string; detail?: string }[] | null>(null);
  const firstRender = useRef(true);

  const saveLabel = useCallback(
    async (versionNo: number) => {
      setSaving(true);
      try {
        const res = await fetch(`/api/sites/${siteId}/versions/${versionNo}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ label: draft }),
        });
        if (res.ok) {
          const label = (draft.trim() || null) as string | null;
          setRows((prev) => prev.map((r) => (r.versionNo === versionNo ? { ...r, label } : r)));
        }
      } finally {
        setSaving(false);
        setEditing(null);
        router.refresh();
      }
    },
    [siteId, draft, router]
  );

  const loadDiff = useCallback(async () => {
    setDiffLoading(true);
    setDiffError(null);
    try {
      const res = await fetch(`/api/sites/${siteId}/versions/diff?from=${from}&to=${to}`);
      if (!res.ok) throw new Error("diff failed");
      const data = (await res.json()) as { changes?: { kind: string; path: string; detail?: string }[] };
      setChanges(data.changes ?? []);
    } catch {
      setDiffError(labels.diffFailed);
    } finally {
      setDiffLoading(false);
    }
  }, [siteId, from, to, labels.diffFailed]);

  // Load the diff automatically whenever the range changes while open.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (showDiff) void loadDiff();
  }, [showDiff, loadDiff]);

  if (rows.length === 0) return null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setShowDiff((v) => !v)}
          className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-3 text-xs text-slate-200 hover:bg-white/[0.06]"
        >
          <GitCompare className="h-3.5 w-3.5" />
          {labels.diff}
        </button>
        {showDiff ? (
          <>
            <select
              value={from}
              onChange={(e) => setFrom(Number(e.target.value))}
              className="h-9 rounded-xl border border-line bg-surface px-2 text-xs text-slate-200"
              aria-label={labels.diffFrom}
            >
              {rows.map((r) => (
                <option key={r.versionNo} value={r.versionNo}>v{r.versionNo}{r.label ? ` · ${r.label}` : ""}</option>
              ))}
            </select>
            <span className="text-xs text-slate-500">→</span>
            <select
              value={to}
              onChange={(e) => setTo(Number(e.target.value))}
              className="h-9 rounded-xl border border-line bg-surface px-2 text-xs text-slate-200"
              aria-label={labels.diffTo}
            >
              {rows.map((r) => (
                <option key={r.versionNo} value={r.versionNo}>v{r.versionNo}{r.label ? ` · ${r.label}` : ""}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void loadDiff()}
              disabled={diffLoading}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-white/[0.04] px-3 text-xs text-slate-200 hover:bg-white/[0.08]"
            >
              {diffLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {labels.loading}
            </button>
          </>
        ) : null}
      </div>

      {showDiff ? (
        <div className="rounded-2xl border border-line bg-surface/60 p-4">
          {diffError ? (
            <p className="text-sm text-red-300">{diffError}</p>
          ) : changes && changes.length === 0 ? (
            <p className="text-sm text-slate-400">{labels.diffEmpty}</p>
          ) : changes ? (
            <ul className="space-y-1.5">
              {changes.map((c, i) => (
                <li key={i} className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`rounded-lg border px-2 py-0.5 ${KIND_STYLE[c.kind] ?? "border-line bg-white/[0.04] text-slate-300"}`}>
                    {labels.kind[c.kind] ?? c.kind}
                  </span>
                  <span className="font-mono text-slate-300">{c.path}</span>
                  {c.detail ? <span className="text-slate-500">{c.detail}</span> : null}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <ul className="space-y-3">
        {rows.map((v) => (
          <li
            key={v.versionNo}
            className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-surface/60 p-3 ${
              v.isCurrent ? "border-indigo-400/40 bg-indigo-400/[0.04]" : "border-line"
            }`}
          >
            <div className="min-w-0">
              <span className="font-mono text-xs text-slate-300">v{v.versionNo}</span>
              {v.isCurrent ? (
                <span className="ml-2 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-xs text-emerald-300">
                  {labels.current}
                </span>
              ) : null}
              {v.label ? <span className="ml-2 truncate text-xs text-slate-300">{v.label}</span> : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!v.isCurrent ? (
                <a
                  href={`/dashboard/sites/${siteId}/versions/${v.versionNo}/preview`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white/[0.02] px-2.5 text-xs text-slate-300 hover:bg-white/[0.06]"
                >
                  {labels.preview}
                </a>
              ) : null}
              {editing === v.versionNo ? (
              <div className="flex items-center gap-2">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={80}
                  className="h-8 w-44 rounded-lg border border-line bg-surface px-2 text-xs text-slate-200"
                  placeholder={labels.rename}
                />
                <button
                  type="button"
                  onClick={() => void saveLabel(v.versionNo)}
                  disabled={saving}
                  className="inline-flex h-8 items-center rounded-lg border border-indigo-400/40 bg-indigo-400/10 px-2.5 text-xs text-indigo-200"
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : labels.save}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="inline-flex h-8 items-center rounded-lg border border-line px-2 text-xs text-slate-400"
                  aria-label={labels.cancel}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEditing(v.versionNo);
                  setDraft(v.label ?? "");
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white/[0.02] px-2.5 text-xs text-slate-300 hover:bg-white/[0.06]"
              >
                <Pencil className="h-3.5 w-3.5" />
                {labels.rename}
              </button>
            )}
            {!v.isCurrent ? (
              <button
                type="button"
                disabled={restoring === v.versionNo}
                onClick={async () => {
                  if (!window.confirm(labels.restoreConfirm)) return;
                  setRestoring(v.versionNo);
                  try {
                    const res = await fetch(`/api/sites/${siteId}/versions/${v.versionNo}/restore`, { method: "POST" });
                    if (res.ok) {
                      router.refresh();
                    } else {
                      const data = (await res.json().catch(() => ({}))) as { code?: string };
                      setDiffError(data.code === "PENDING_PLAN_LOCK" ? labels.restoreLocked : labels.restoreFailed);
                    }
                  } catch {
                    setDiffError(labels.restoreFailed);
                  } finally {
                    setRestoring(null);
                  }
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-400/[0.06] px-2.5 text-xs text-amber-200 hover:bg-amber-400/[0.12]"
              >
                {restoring === v.versionNo ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Undo2 className="h-3.5 w-3.5" />}
                {labels.restore}
              </button>
            ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
