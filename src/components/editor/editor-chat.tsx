"use client";

// Editor chat rail (roadmap V8): context-aware capture, NOT an executor.
// Every message becomes a QUEUED task bound to the current selection; the
// header chips update with page navigation, while the conversation history
// persists (site-scoped Message rows) across page switches and sessions.

import { useEffect, useRef, useState } from "react";
import { Loader2, Send, Sparkles } from "lucide-react";
import { makeT, makeTf } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SfRef, TaskRef } from "@/modules/editor/refs";

export type ChatMessageUI = { id: string; role: "user" | "assistant"; content: string };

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
  queuedCount,
  onTasksChanged,
  onMessagesChanged,
  onOpenTasks,
}: {
  siteId: string;
  locale: string;
  siteName: string;
  messages: ChatMessageUI[];
  activePageTitle: string;
  selection: SfRef | null;
  queuedCount: number;
  onTasksChanged: (tasks: unknown[]) => void;
  onMessagesChanged: (messages: ChatMessageUI[]) => void;
  onOpenTasks: () => void;
}) {
  const t = makeT(locale);
  const tf = makeTf(locale);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages.length, busy]);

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
      if (!res.ok) {
        setNotice(data.error ?? t("auth.err.generic"));
        return;
      }
      onMessagesChanged((data.messages ?? []).map((m) => ({ id: m.id, role: m.role === "user" ? "user" : "assistant", content: m.content })));
      if (data.tasks) onTasksChanged(data.tasks);
      setInput("");
      onOpenTasks();
    } catch {
      setNotice(t("auth.err.generic"));
    } finally {
      setBusy(false);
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
        {queuedCount > 0 ? (
          <button type="button" onClick={onOpenTasks} className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
            {tf("ve.runAll", { n: queuedCount })}
          </button>
        ) : null}
      </div>

      <div ref={scrollRef} className="scroll-slim min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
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
        {notice ? <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">{notice}</div> : null}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="flex items-center gap-2 border-t border-line px-3 py-2.5"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t("chat.placeholder")}
          className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-white/[0.04] px-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/30"
        />
        <Button type="submit" size="sm" disabled={busy || !input.trim()} className="h-10 px-3">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </form>
    </div>
  );
}
