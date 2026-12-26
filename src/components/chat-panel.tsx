"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Sparkles, X, Wand2, ArrowUpRight } from "lucide-react";
import { makeT, makeTf } from "@/i18n/client";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ChatMessage = { role: "user" | "assistant"; content: string };
export type PendingPlan = {
  id: string;
  summary: string;
  ops: { type: string; params: Record<string, unknown> }[];
};

const OP_KEYS: Record<string, string> = {
  setBrandColor: "op.setBrandColor",
  setTheme: "op.setTheme",
  rewriteSectionText: "op.rewriteSectionText",
  addSection: "op.addSection",
  updateContact: "op.updateContact",
  addContentType: "op.addContentType",
};

const SUGGESTION_KEYS = ["chat.sug1", "chat.sug2", "chat.sug3", "chat.sug4"];

export function ChatPanel({
  siteId,
  locale,
  siteName,
  initialMessages,
  initialPendingPlan,
  accent,
  accentSoft,
}: {
  siteId: string;
  locale: string;
  siteName: string;
  initialMessages: ChatMessage[];
  initialPendingPlan: PendingPlan | null;
  accent: string;
  accentSoft: string;
}) {
  const t = makeT(locale);
  const tf = makeTf(locale);
  const router = useRouter();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [pendingPlan, setPendingPlan] = useState<PendingPlan | null>(initialPendingPlan);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [quotaHit, setQuotaHit] = useState(false);
  const [extendOpen, setExtendOpen] = useState(false);
  const [extendDesc, setExtendDesc] = useState("");

  async function send(text: string) {
    if (!text.trim() || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/sites/${siteId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        plan?: PendingPlan;
        messages?: ChatMessage[];
        code?: string;
        error?: string;
      };
      if (res.status === 402) {
        setQuotaHit(true);
        setNotice(data.error ?? null);
        return;
      }
      if (res.status === 409) {
        setNotice(t("chat.pendingNotice"));
        return;
      }
      if (!res.ok || !data.plan) {
        setNotice(data.error ?? t("auth.err.generic"));
        return;
      }
      setMessages(data.messages ?? [...messages, { role: "user", content: text.trim() }, { role: "assistant", content: data.plan.summary }]);
      setPendingPlan(data.plan);
      setInput("");
    } catch {
      setNotice(t("auth.err.generic"));
    } finally {
      setBusy(false);
    }
  }

  async function apply() {
    if (!pendingPlan || busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/plans/${pendingPlan.id}/apply`, { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as {
        applied?: boolean;
        opsApplied?: number;
        opsRejected?: { type: string; reason: string }[];
        error?: string;
      };
      if (res.ok && data.applied) {
        const rejected = data.opsRejected ?? [];
        if (rejected.length > 0) {
          // Phase 1 (S2): rejected ops are shown WITH their reason instead of
          // a bare success toast — the cycle stays transparent end to end.
          const list = rejected
            .map((r) => `${t((OP_KEYS[r.type] ?? "op.rewriteSectionText") as never)} — ${r.reason}`)
            .join("\n");
          // Roadmap V7: composed copy comes from the dictionaries via the
          // interpolating tf() — no inline locale ternaries in components.
          const head = tf("chat.rejectedHead", {
            applied: data.opsApplied ?? 0,
            rejected: rejected.length,
          });
          setNotice(`${head}\n${list}`);
        } else {
          toast({ title: t("common.success"), description: t("chat.applied"), variant: "success" });
        }
        setPendingPlan(null);
        router.refresh();
      } else {
        setNotice(data.error ?? t("auth.err.generic"));
      }
    } finally {
      setBusy(false);
    }
  }

  async function discard() {
    if (!pendingPlan || busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/plans/${pendingPlan.id}/discard`, { method: "POST" });
      if (res.ok) {
        setPendingPlan(null);
        toast({ title: t("common.success"), description: t("chat.discarded"), variant: "info" });
      } else {
        setNotice(t("auth.err.generic"));
      }
    } finally {
      setBusy(false);
    }
  }

  async function submitExtend() {
    if (!extendDesc.trim() || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/sites/${siteId}/extend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: extendDesc.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { plan?: PendingPlan; code?: string; error?: string };
      if (res.status === 402) {
        setQuotaHit(true);
        setNotice(data.error ?? null);
        return;
      }
      if (res.status === 409) {
        setNotice(t("chat.pendingNotice"));
        return;
      }
      if (!res.ok || !data.plan) {
        setNotice(data.error ?? t("auth.err.generic"));
        return;
      }
      setMessages((m) => [...m, { role: "assistant", content: data.plan!.summary }]);
      setPendingPlan(data.plan);
      setExtendOpen(false);
      setExtendDesc("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {/* Floating trigger */}
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn-grad fixed bottom-5 end-5 z-[80] flex h-13 items-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold text-white shadow-2xl"
          style={{ boxShadow: `0 10px 35px ${accentSoft}, 0 4px 12px rgba(0,0,0,0.35)` }}
        >
          <Sparkles className="h-4 w-4" />
          {t("chat.title")}
        </button>
      ) : null}

      {/* Slide-over panel */}
      {open ? (
        <aside
          role="dialog"
          aria-label={t("chat.title")}
          className="fixed inset-y-0 end-0 z-[90] flex w-full max-w-[400px] flex-col border-s border-line bg-surface/95 backdrop-blur-xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white" style={{ background: accent }}>
                <Sparkles className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{t("chat.title")}</p>
                <p className="truncate text-xs text-slate-500">{siteName}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setExtendOpen(true)}
                title={t("chat.extend")}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs font-medium text-slate-300 hover:bg-white/5"
              >
                <Wand2 className="h-3.5 w-3.5" />
                {t("chat.extend")}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t("common.close")}
                className="grid h-8 w-8 place-items-center rounded-lg border border-line text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="scroll-slim flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">{t("chat.empty")}</p>
            ) : (
              messages.map((m, i) => (
                <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed",
                      m.role === "user"
                        ? "rounded-ee-sm text-white"
                        : "rounded-es-sm border border-line bg-white/[0.04] text-slate-300"
                    )}
                    style={m.role === "user" ? { background: accent } : undefined}
                  >
                    {m.content}
                  </div>
                </div>
              ))
            )}

            {/* Pending plan card — the mandatory confirm gate */}
            {pendingPlan ? (
              <div className="rounded-2xl border border-accent/40 bg-accent/[0.07] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-indigo-300">{t("chat.planSummary")}</p>
                <p className="mt-2 text-xs leading-relaxed text-slate-200">{pendingPlan.summary}</p>
                <ul className="mt-3 space-y-1.5">
                  {pendingPlan.ops.map((op, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-3" />
                      {t((OP_KEYS[op.type] ?? "op.rewriteSectionText") as never)}
                      <ArrowUpRight className="h-3 w-3 text-slate-500" />
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex gap-2">
                  <Button size="sm" onClick={apply} disabled={busy} className="flex-1">
                    {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                    {t("chat.apply")}
                  </Button>
                  <Button size="sm" variant="outline" onClick={discard} disabled={busy}>
                    {t("chat.discard")}
                  </Button>
                </div>
              </div>
            ) : null}

            {notice ? (
              <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-200">
                {notice}
              </div>
            ) : null}
            {quotaHit ? (
              <Link href="/dashboard/billing" className="block rounded-xl border border-accent/40 bg-accent/10 px-3 py-3 text-center text-xs font-semibold text-indigo-200 hover:bg-accent/20">
                {t("quota.upgradeNow")} →
              </Link>
            ) : null}
          </div>

          {/* Suggestions + input */}
          <div className="border-t border-line px-4 py-3">
            <div className="scroll-slim mb-2.5 flex gap-1.5 overflow-x-auto pb-1">
              {SUGGESTION_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => send(t(k as never))}
                  className="shrink-0 rounded-full border border-line bg-white/[0.03] px-3 py-1.5 text-[11px] text-slate-300 transition-colors hover:bg-white/[0.08]"
                >
                  {t(k as never)}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
              className="flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t("chat.placeholder")}
                className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-white/[0.04] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
              <Button type="submit" size="sm" disabled={busy || !input.trim()} className="h-11 px-4">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {t("chat.send")}
              </Button>
            </form>
          </div>
        </aside>
      ) : null}

      {/* Extend modal */}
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
                <X className="h-4 w-4" />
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
              <Button size="sm" onClick={submitExtend} disabled={busy || extendDesc.trim().length < 3}>
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                {t("chat.extendSubmit")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
