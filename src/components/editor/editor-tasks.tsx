"use client";

// Task queue rail (roadmap V8): the review surface. Requests land here and
// WAIT — the user can edit, reorder, delete, then approve the batch with one
// command. THE RUN LOOP LIVES IN THE SHELL (preview-editor): the rail only
// renders state and receives `running` + `onRun`, so both the AI-chat chip
// and this rail trigger the SAME execution. After the run, "Undo batch" is
// offered via a ledger version restore.

import { useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Play, RotateCcw, Trash2, X } from "lucide-react";
import { makeT, makeTf } from "@/i18n/client";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { EditorTask } from "@/modules/editor/tasks";

export function EditorTasks({
  siteId,
  locale,
  tasks,
  hasPendingPlan,
  buildQueuedNote,
  canUndoBatch,
  preBatchVersion,
  running,
  onRun,
  onTasksChanged,
  onUndoBatch,
  onDiscardPendingPlan,
}: {
  siteId: string;
  locale: string;
  tasks: EditorTask[];
  hasPendingPlan: boolean;
  buildQueuedNote: boolean;
  canUndoBatch: boolean;
  preBatchVersion: number | null;
  /** True while the shell's run loop is in flight (blocks mutations). */
  running: boolean;
  /** Start/continue the batch run (shell-owned loop). */
  onRun: () => void | Promise<void>;
  onTasksChanged: (tasks: EditorTask[]) => void;
  onUndoBatch: () => void;
  onDiscardPendingPlan: () => void;
}) {
  const t = makeT(locale);
  const tf = makeTf(locale);
  const { toast } = useToast();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const queued = tasks.filter((task) => task.status === "QUEUED");
  const finished = tasks.filter((task) => task.status === "DONE" || task.status === "FAILED" || task.status === "CANCELLED");

  async function patchTask(id: string, body: Record<string, unknown>) {
    const res = await fetch(`/api/sites/${siteId}/editor-tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as { tasks?: EditorTask[]; error?: string };
    if (res.ok && data.tasks) onTasksChanged(data.tasks);
    else toast({ title: t("common.error"), description: data.error ?? t("auth.err.generic"), variant: "error" });
  }

  async function removeTask(id: string) {
    const res = await fetch(`/api/sites/${siteId}/editor-tasks/${id}`, { method: "DELETE" });
    const data = (await res.json().catch(() => ({}))) as { tasks?: EditorTask[]; error?: string };
    if (res.ok && data.tasks) onTasksChanged(data.tasks);
  }

  function move(index: number, dir: -1 | 1) {
    const ids = tasks.map((task) => task.id);
    const j = index + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[index], ids[j]] = [ids[j], ids[index]];
    void fetch(`/api/sites/${siteId}/editor-tasks`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order: ids }),
    })
      .then((res) => res.json())
      .then((data: { tasks?: EditorTask[] }) => {
        if (data.tasks) onTasksChanged(data.tasks);
      })
      .catch(() => undefined);
  }

  function statusBadge(task: EditorTask) {
    const map: Record<string, string> = {
      QUEUED: "bg-slate-500/15 text-slate-300",
      RUNNING: "bg-indigo-500/20 text-indigo-200",
      DONE: "bg-emerald-500/15 text-emerald-300",
      FAILED: "bg-rose-500/15 text-rose-300",
      CANCELLED: "bg-slate-500/10 text-slate-500",
    };
    return <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", map[task.status] ?? map.QUEUED)}>{task.status}</span>;
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {hasPendingPlan ? (
        <div className="mx-3 mt-3 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
          {t("ve.pendingPlanNotice")}
          <button type="button" onClick={onDiscardPendingPlan} className="ms-2 font-semibold underline">
            {t("ve.discardPending")}
          </button>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
        <p className="text-xs text-slate-400">{running ? t("ve.running") : t("ve.tasksTab")}</p>
        <Button type="button" size="sm" className="h-8 px-3" onClick={() => void onRun()} disabled={running || queued.length === 0 || hasPendingPlan}>
          {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
          {running ? t("ve.running") : tf("ve.runAll", { n: queued.length })}
        </Button>
      </div>

      <div className="scroll-slim min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-3">
        {tasks.length === 0 ? <p className="rounded-xl border border-dashed border-line p-5 text-center text-[11px] leading-relaxed text-slate-500">{t("ve.tasksEmpty")}</p> : null}

        {tasks.map((task, index) => (
          <div key={task.id} className={cn("rounded-xl border p-2.5", task.status === "RUNNING" ? "border-indigo-400/50 bg-indigo-500/[0.06]" : "border-line bg-white/[0.02]")}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-indigo-500/20 text-[10px] font-bold text-indigo-200">{index + 1}</span>
                {statusBadge(task)}
                {task.ref?.num ? <span className="shrink-0 rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-slate-300">#{task.ref.num}</span> : null}
              </div>
              <div className="flex shrink-0 items-center gap-0.5">
                <button type="button" aria-label={t("wg.moveUp")} disabled={running || index === 0} onClick={() => move(index, -1)} className="rounded p-1 text-slate-400 hover:bg-white/[0.08] disabled:opacity-30">
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label={t("wg.moveDown")} disabled={running || index === tasks.length - 1} onClick={() => move(index, 1)} className="rounded p-1 text-slate-400 hover:bg-white/[0.08] disabled:opacity-30">
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                {task.status === "QUEUED" ? (
                  <button type="button" aria-label={t("common.delete")} disabled={running} onClick={() => void removeTask(task.id)} className="rounded p-1 text-rose-300 hover:bg-rose-500/10 disabled:opacity-30">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </div>

            {editing === task.id ? (
              <div className="mt-2 space-y-1.5">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-line bg-white/[0.04] p-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent/30"
                />
                <div className="flex justify-end gap-1.5">
                  <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => setEditing(null)}>
                    <X className="h-3 w-3" />
                  </Button>
                  <Button
                    size="sm"
                    className="h-7 px-2"
                    disabled={draft.trim().length < 2}
                    onClick={() => {
                      void patchTask(task.id, { instruction: draft.trim() });
                      setEditing(null);
                    }}
                  >
                    {t("common.save")}
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (task.status === "QUEUED") {
                    setEditing(task.id);
                    setDraft(task.instruction);
                  }
                }}
                className="mt-1.5 block w-full text-start text-xs leading-relaxed text-slate-200"
              >
                {task.instruction}
              </button>
            )}

            {task.note ? <p className="mt-1 text-[10px] text-amber-300/90">✎ {task.note}</p> : null}
            {task.result?.summary ? <p className="mt-1.5 text-[10px] leading-relaxed text-slate-400">{task.result.summary}</p> : null}
            {task.result?.failed && task.result.failed.length > 0 ? (
              <p className="mt-1 text-[10px] text-rose-300/90">{task.result.failed.map((f) => f.reason).join(" · ").slice(0, 200)}</p>
            ) : null}
            {task.result?.error ? <p className="mt-1 text-[10px] text-rose-300/90">{task.result.error}</p> : null}
            {task.status === "FAILED" || task.status === "CANCELLED" ? (
              <button type="button" onClick={() => void patchTask(task.id, { status: "QUEUED" })} className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-300 hover:underline">
                <RotateCcw className="h-3 w-3" />
                {t("ve.requeue")}
              </button>
            ) : null}
          </div>
        ))}

        {finished.length > 0 && !running ? (
          <p className="text-center text-[10px] text-slate-600">
            {finished.length} {t("ve.tasksTab").toLowerCase()} · v{tasks.find((task) => task.result?.versionNo)?.result?.versionNo ?? "—"}
          </p>
        ) : null}
      </div>

      {canUndoBatch && preBatchVersion !== null ? (
        <div className="border-t border-line px-3 py-2.5">
          <Button type="button" variant="outline" size="sm" className="h-8 w-full" onClick={onUndoBatch}>
            {tf("ve.undoBatch", { n: preBatchVersion })}
          </Button>
        </div>
      ) : null}
      {buildQueuedNote ? (
        <p className="border-t border-line px-3 py-2 text-[10px] leading-relaxed text-emerald-300/90">{t("ve.rebuildQueued")}</p>
      ) : null}
    </div>
  );
}
