"use client";

// Editor chat rail (roadmap V8 + workspace redesign): THE single AI surface.
// Context-aware capture, NOT an executor — every message becomes a QUEUED
// task bound to the current selection; the header chips update with page
// navigation, while the conversation history persists (site-scoped Message
// rows) across page switches and sessions.
//
// Absorbed from the REMOVED preview ChatPanel (workspace redesign — one AI
// interface instead of two):
//   • Extend site (AI plan for new pages/content) with quota handling;
//   • The pending ChangePlan card (apply / discard) — a pending plan from any
//     AI surface now resolves here instead of blocking the preview page.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2, Play, Send, Sparkles, Trash2, Wand2 } from "lucide-react";
import { makeT, makeTf } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SfRef, TaskRef } from "@/modules/editor/refs";
import type { EditorTask } from "@/modules/editor/tasks";

export type ChatMessageUI = { id: string; role: "user" | "assistant"; content: string };

export type PendingPlanUI = { id: string; summary: string } | null;

export function refToTaskRef(ref: SfRef | null): TaskRef | undefined {
  if (!ref) return undefined;
  return {
    num: ref.num,
    kind: ref.kind,
    pagePath: ref.pagePath,
    sectionId: ref.sectionId,
    sectionType: ref.sectionType,
    widgetId: ref.widgetId,
    widget: ref.widget,
    shellArea: ref.shellArea,
    propPath: ref.propPath,
    label: ref.label,
  };
}

export function EditorChat({
  siteId,
  locale,
  siteName,
  messages,
  activePageTitle,
  selection,
  tasks,
  running,
  queuedCount,
  pendingPlan,
  canManage,
  onTasksChanged,
  onMessagesChanged,
  onRunQueue,
  onPlanCreated,
  onPlanApplied,
  onPlanDiscarded,
}: {
  siteId: string;
  locale: string;
  siteName: string;
  messages: ChatMessageUI[];
  activePageTitle: string;
  selection: SfRef | null;
  /** Full task list — the QUEUED notes render above the input with their
   *  target label, so every note says WHICH element it is about. */
  tasks: EditorTask[];
  /** True while the shell's run loop is in flight. */
  running: boolean;
  queuedCount: number;
  /** Pending ChangePlan (from extend or any AI surface) — apply/discard here. */
  pendingPlan: PendingPlanUI;
  /** MANAGER+ — extend and plan apply/discard spend AI tokens. */
  canManage: boolean;
  onTasksChanged: (tasks: unknown[]) => void;
  onMessagesChanged: (messages: ChatMessageUI[]) => void;
  /** Run the queued batch — the rail swaps to Tasks ONLY on this explicit
   *  action; typing messages never bounces the user to another tab. */
  onRunQueue: () => void | Promise<void>;
  /** Extend produced a new pending plan — the shell refetches editor-state. */
  onPlanCreated: () => void;
  /** Plan applied — the shell refetches and bundle engines rebuild once. */
  onPlanApplied: () => void;
  /** Plan discarded — the shell refetches (lock lifts). */
  onPlanDiscarded: () => void;
}) {
  const t = makeT(locale);
  const tf = makeTf(locale);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [quotaHit, setQuotaHit] = useState(false);
  const [extendOpen, setExtendOpen] = useState(false);
  const [extendDesc, setExtendDesc] = useState("");
  const [planBusy, setPlanBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const queuedTasks = tasks.filter((task) => task.status === "QUEUED");

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages.length, busy]);

  async function removeTask(id: string) {
    const res = await fetch(`/api/sites/${siteId}/editor-tasks/${id}`, { method: "DELETE" });
    const data = (await res.json().catch(() => ({}))) as { tasks?: EditorTask[]; error?: string };
    if (res.ok && data.tasks) onTasksChanged(data.tasks);
  }

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/sites/${siteId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          editor: { mode: "task", locale, ref: refToTaskRef(selection) },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { task?: unknown; tasks?: unknown[]; messages?: { id: string; role: string; content: string }[]; error?: string; code?: string };
      if (res.status === 402) {
        setQuotaHit(true);
        setNotice(data.error ?? null);
        return;
      }
      if (!res.ok) {
        setNotice(data.error ?? t("auth.err.generic"));
        return;
      }
      onMessagesChanged((data.messages ?? []).map((m) => ({ id: m.id, role: m.role === "user" ? "user" : "assistant", content: m.content })));
      if (data.tasks) onTasksChanged(data.tasks);
      setInput("");
      // Deliberately NO tab switch — notes accumulate in the queue until the
      // user presses Run (the chip below).
    } catch {
      setNotice(t("auth.err.generic"));
    } finally {
      setBusy(false);
    }
  }

  // ---- Extend site (absorbed from the preview ChatPanel) ----
  async function submitExtend() {
    if (!extendDesc.trim() || planBusy) return;
    setPlanBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/sites/${siteId}/extend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: extendDesc.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { plan?: { id: string; summary: string }; error?: string };
      if (res.status === 402) {
        setQuotaHit(true);
        setNotice(data.error ?? null);
        return;
      }
      if (!res.ok || !data.plan) {
        setNotice(data.error ?? t("auth.err.generic"));
        return;
      }
      onPlanCreated();
      setExtendOpen(false);
      setExtendDesc("");
    } finally {
      setPlanBusy(false);
    }
  }

  async function applyPlan() {
    if (!pendingPlan || planBusy) return;
    setPlanBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/sites/${siteId}/plans/${pendingPlan.id}/apply`, { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { applied?: boolean; error?: string };
      if (res.ok && data.applied) {
        onPlanApplied();
        setNotice(t("chat.applied"));
      } else {
        setNotice(data.error ?? t("auth.err.generic"));
      }
    } finally {
      setPlanBusy(false);
    }
  }

  async function discardPlan() {
    if (!pendingPlan || planBusy) return;
    setPlanBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/sites/${siteId}/plans/${pendingPlan.id}/discard`, { method: "POST" });
      if (res.ok) onPlanDiscarded();
      else setNotice(t("auth.err.generic"));
    } finally {
      setPlanBusy(false);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* context chips — refresh with page navigation + selection */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-line px-3 py-2">
        <span className="inline-flex max-w-full items-center gap-1 truncate rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] text-slate-300">
          <Sparkles className="h-3 w-3 text-indigo-300" />
          {tf("ve.pageChip", { page: activePageTitle })}
        </span>
        {selection ? (
          <span className="inline-flex max-w-full items-center gap-1 truncate rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] text-indigo-200 ring-1 ring-indigo-400/30">
            {tf("ve.selectionChip", { label: selection.label.slice(0, 40) })}
          </span>
        ) : null}
        {canManage ? (
          <button
            type="button"
            onClick={() => setExtendOpen(true)}
            title={t("chat.extend")}
            className="ms-auto inline-flex h-7 items-center gap-1 rounded-lg border border-line px-2 text-[10px] font-medium text-slate-300 hover:bg-white/[0.06]"
          >
            <Wand2 className="h-3 w-3" />
            {t("chat.extend")}
          </button>
        ) : null}
      </div>

      <div ref={scrollRef} className="scroll-slim min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
        {selection?.kind === "region" ? (
          <div className="rounded-xl border border-indigo-400/30 bg-indigo-500/[0.07] px-3 py-2 text-[11px] leading-relaxed text-indigo-200">
            <p className="font-semibold">{tf("ve.selectionChip", { label: selection.label.slice(0, 40) })}</p>
            <p className="mt-1">{t("ve.regionNote")}</p>
          </div>
        ) : null}
        <p className="rounded-xl border border-line bg-white/[0.02] px-3 py-2 text-[11px] leading-relaxed text-slate-400">{t("ve.chatHint")}</p>
        {messages.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500">{t("chat.empty")}</p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[88%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-xs leading-relaxed",
                  m.role === "user" ? "rounded-ee-sm bg-indigo-500 text-white" : "rounded-es-sm border border-line bg-white/[0.04] text-slate-300"
                )}
              >
                {m.content}
              </div>
            </div>
          ))
        )}

        {/* Pending plan card — the confirm gate for AI plans (extend flow) */}
        {pendingPlan ? (
          <div className="rounded-2xl border border-indigo-400/40 bg-indigo-500/[0.07] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-indigo-300">{t("chat.planSummary")}</p>
            <p className="mt-2 text-xs leading-relaxed text-slate-200">{pendingPlan.summary}</p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" onClick={applyPlan} disabled={planBusy} className="flex-1">
                {planBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                {t("chat.apply")}
              </Button>
              <Button size="sm" variant="outline" onClick={discardPlan} disabled={planBusy}>
                {t("chat.discard")}
              </Button>
            </div>
          </div>
        ) : null}

        {notice ? <div className="whitespace-pre-wrap rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">{notice}</div> : null}
        {quotaHit ? (
          <Link href="/dashboard/billing" className="block rounded-xl border border-indigo-400/40 bg-indigo-500/10 px-3 py-2.5 text-center text-xs font-semibold text-indigo-200 hover:bg-indigo-500/20">
            {t("quota.upgradeNow")} →
          </Link>
        ) : null}
      </div>

      {/* Queued notes — each note states WHICH element it targets, right
          above the input where the user just wrote it. */}
      {queuedTasks.length > 0 ? (
        <div className="scroll-slim max-h-44 shrink-0 space-y-1.5 overflow-y-auto border-t border-line px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{t("ve.notesQueue")}</p>
          {queuedTasks.map((task) => (
            <div key={task.id} className="rounded-xl border border-amber-400/25 bg-amber-500/[0.06] px-2.5 py-1.5">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-[10px] font-semibold text-amber-200">
                  {tf("ve.taskTarget", { label: task.ref?.label?.slice(0, 50) || t("ve.noTarget") })}
                </span>
                <button
                  type="button"
                  aria-label={t("common.delete")}
                  disabled={running}
                  onClick={() => void removeTask(task.id)}
                  className="ms-auto shrink-0 rounded p-0.5 text-slate-400 hover:bg-white/[0.08] hover:text-rose-300 disabled:opacity-40"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
              <p className="mt-0.5 whitespace-pre-wrap text-[11px] leading-relaxed text-slate-200">{task.note || task.instruction}</p>
            </div>
          ))}
        </div>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="shrink-0 border-t border-line px-3 py-2.5"
      >
        {/* THE Run control lives at the bottom of the chat box — lit whenever
            work is queued; pressing it swaps the rail to Tasks. */}
        {queuedCount > 0 ? (
          <Button
            type="button"
            onClick={() => void onRunQueue()}
            disabled={running}
            className="mb-2 h-9 w-full border border-amber-400/40 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25"
          >
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {running ? t("ve.running") : tf("ve.runAll", { n: queuedCount })}
          </Button>
        ) : null}
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              // Enter sends; Shift+Enter = newline (standard chat UX).
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send();
              }
            }}
            rows={3}
            placeholder={t("chat.placeholder")}
            className="max-h-56 min-h-[72px] w-full flex-1 resize-y rounded-xl border border-line bg-white/[0.04] px-3 py-2.5 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
          <Button type="submit" size="sm" disabled={busy || !input.trim()} className="h-10 px-3">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </form>

      {/* Extend modal (absorbed from the preview ChatPanel) */}
      {extendOpen ? (
        <div className="fixed inset-0 z-[95] grid place-items-center bg-black/60 px-4" role="dialog" aria-modal="true" aria-label={t("chat.extendTitle")}>
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <h2 className="text-base font-semibold text-white">{t("chat.extendTitle")}</h2>
              <button
                type="button"
                onClick={() => setExtendOpen(false)}
                aria-label={t("common.close")}
                className="grid h-8 w-8 place-items-center rounded-lg border border-line text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-400">{t("chat.extendDesc")}</p>
            <textarea
              value={extendDesc}
              onChange={(e) => setExtendDesc(e.target.value)}
              rows={4}
              placeholder={t("chat.extendPlaceholder")}
              className="mt-4 w-full rounded-xl border border-line bg-white/[0.04] p-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/30"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setExtendOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button size="sm" onClick={submitExtend} disabled={planBusy || extendDesc.trim().length < 3}>
                {planBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                {t("chat.extendSubmit")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
