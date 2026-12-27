"use client";

// AI support chat — shared by the support page (variant="page") and the
// floating dashboard widget (variant="panel"). Both talk to the SAME active
// server conversation, so history is shared and never forks.
//
// The server owns every decision (quota, injection screening, escalation);
// this component only renders states and maps machine codes → localized
// strings. All sc.* strings exist in en + fa dictionaries.

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowUpCircle, Loader2, MessageCirclePlus, ShieldAlert } from "lucide-react";
import { makeT, makeTf } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ChatMessage = {
  id: string;
  role: string;
  content: string;
  flagged: boolean;
  createdAt: string;
};

type Overview = {
  enabled: boolean;
  usable: boolean;
  conversation: { id: string; status: string; escalatedTicketId: string | null } | null;
  quota: { messages: { used: number; quota: number | null }; tokens: { used: number; quota: number } };
  planName: string;
  maxMsgChars: number;
  strikes: number;
  conversationId: string | null;
  messages: ChatMessage[];
};

type SendResult = {
  kind?: "reply" | "escalated" | "refused";
  reply?: string;
  conversationId?: string;
  ticketId?: string;
  cannedCode?: string;
  strikes?: number;
  locked?: boolean;
  quota?: Overview["quota"];
  error?: string;
  code?: string;
  retryAfterSeconds?: number;
};

const CANNED_TO_KEY: Record<string, string> = {
  SUPPORT_CANNED_INJECTION: "sc.cannedInjection",
  SUPPORT_CANNED_REPEAT: "sc.cannedRepeat",
  SUPPORT_CANNED_LOCKED: "sc.cannedLocked",
};

// Server-persisted canned markers (support/service.ts CANNED) are mapped to
// localized text AT RENDER TIME — the same marker also comes back through
// history reloads, so both live bubbles and stored rows localize identically.
const CONTENT_MARKERS: Record<string, string> = {
  "__CANNED_INJECTION__": "sc.cannedInjection",
  "__CANNED_REPEAT__": "sc.cannedRepeat",
  "__CANNED_LOCKED__": "sc.cannedLocked",
  "__CANNED_HUMAN__": "sc.cannedHuman",
};

function displayContent(m: ChatMessage, t: (k: never) => string): string {
  return CONTENT_MARKERS[m.content] ? t(CONTENT_MARKERS[m.content] as never) : m.content;
}

export function SupportChat({ locale, variant = "page" }: { locale: string; variant?: "page" | "panel" }) {
  const t = makeT(locale);
  const tf = makeTf(locale);
  const [state, setState] = useState<Overview | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [banner, setBanner] = useState<{ tone: "warn" | "info" | "error"; key: string; params?: Record<string, string | number> } | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/support/chat");
      const data = (await res.json().catch(() => null)) as Overview | null;
      if (res.ok && data) {
        setState(data);
        setMessages(data.messages ?? []);
        setLoadState("ready");
        const conv = data.conversation;
        if (conv?.status === "ESCALATED" && conv.escalatedTicketId) {
          setBanner({ tone: "info", key: "sc.escalatedBanner", params: { id: conv.escalatedTicketId.slice(-8).toUpperCase() } });
        } else if (conv && conv.status === "ACTIVE" && data.strikes >= 3) {
          setBanner({ tone: "warn", key: "sc.lockedBanner" });
        }
      } else {
        setLoadState("error");
      }
    } catch {
      setLoadState("error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    // Keep the latest bubble visible after each send.
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const disabled = !state?.enabled || !state?.usable;
  const convStatus = state?.conversation?.status ?? null;
  const locked = convStatus === "ESCALATED" || (state?.strikes ?? 0) >= 3;

  async function send() {
    const text = input.trim();
    if (!text || sending || disabled) return;
    setSending(true);
    setBanner(null);
    // Optimistic user bubble — the server persists it too; the reload below
    // replaces the list with the authoritative rows.
    const optimistic: ChatMessage = {
      id: `tmp-${Date.now()}`,
      role: "user",
      content: text,
      flagged: false,
      createdAt: new Date().toISOString(),
    };
    setMessages((m) => [...m, optimistic]);
    setInput("");
    try {
      const res = await fetch("/api/support/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, conversationId: state?.conversation?.id ?? undefined }),
      });
      const data = (await res.json().catch(() => null)) as SendResult | null;

      if (!res.ok || !data || data.error) {
        // Remove the optimistic bubble only when the server REJECTED the
        // message outright (rate/quota/locked) — for model failures the
        // server kept the user message, so reload instead.
        if (data?.code === "SUPPORT_RATE_LIMITED") {
          setBanner({
            tone: "warn",
            key: "sc.rateLimited",
            params: { n: Math.max(1, Math.round((data.retryAfterSeconds ?? 3600) / 60)) },
          });
          setMessages((m) => m.filter((x) => x.id !== optimistic.id));
        } else if (data?.code === "SUPPORT_QUOTA_MESSAGES" || data?.code === "SUPPORT_QUOTA_TOKENS") {
          setBanner({ tone: "warn", key: "sc.quotaReached" });
          setMessages((m) => m.filter((x) => x.id !== optimistic.id));
        } else if (data?.code === "SUPPORT_LOCKED" || data?.code === "CONVERSATION_NOT_ACTIVE") {
          setBanner({ tone: "warn", key: data.code === "SUPPORT_LOCKED" ? "sc.lockedBanner" : "sc.conversationEscalated" });
          setMessages((m) => m.filter((x) => x.id !== optimistic.id));
        } else {
          // Model/provider failure — the user message IS saved server-side.
          setBanner({ tone: "error", key: "sc.modelFailed" });
        }
        await load();
        return;
      }

      if (data.kind === "refused") {
        const key = CANNED_TO_KEY[data.cannedCode ?? ""] ?? "sc.cannedInjection";
        const cannedBubble: ChatMessage = {
          id: `canned-${Date.now()}`,
          role: "assistant",
          content: t(key as never),
          flagged: true,
          createdAt: new Date().toISOString(),
        };
        setMessages((m) => [...m.slice(0, -1), cannedBubble]); // replace optimistic bubble
        if (data.locked) setBanner({ tone: "warn", key: "sc.lockedBanner" });
        void load(); // re-sync persisted rows in the background
        return;
      }

      const replyBubble: ChatMessage = {
        id: `reply-${Date.now()}`,
        role: "assistant",
        content: data.reply ?? "",
        flagged: false,
        createdAt: new Date().toISOString(),
      };
      setMessages((m) => [...m, replyBubble]);
      if (data.kind === "escalated" && data.ticketId) {
        setBanner({ tone: "info", key: "sc.escalatedBanner", params: { id: data.ticketId.slice(-8).toUpperCase() } });
        // The conversation just became read-only server-side — flip it here
        // too so the composer locks WITHOUT waiting for the next reload.
        if (state?.conversation) {
          setState({
            ...state,
            quota: data.quota ?? state.quota,
            conversation: { ...state.conversation, status: "ESCALATED", escalatedTicketId: data.ticketId },
          });
        }
        return;
      }
      if (data.quota && state) {
        setState({ ...state, quota: data.quota });
      }
    } catch {
      setBanner({ tone: "error", key: "sc.modelFailed" });
      await load();
    } finally {
      setSending(false);
    }
  }

  async function startNew() {
    setBanner(null);
    try {
      const res = await fetch("/api/support/chat/new", { method: "POST" });
      if (res.ok) {
        setMessages([]);
        await load();
      }
    } catch {
      /* transient — the next send re-syncs */
    }
  }

  // ---------- render ----------

  if (loadState === "loading") {
    return (
      <p className="flex items-center gap-2 px-1 py-8 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" /> {t("sc.thinking")}
      </p>
    );
  }

  if (disabled) {
    return (
      <div className={cn("rounded-2xl border border-line bg-surface/60 px-5", variant === "page" ? "py-8" : "py-6")}>
        <p className="flex items-start gap-2 text-sm text-slate-400">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
          {t("sc.unavailable")}
        </p>
      </div>
    );
  }

  const quotaMsgs = state?.quota.messages;
  const maxChars = state?.maxMsgChars ?? 2000;

  return (
    <div className="flex flex-col rounded-2xl border border-line bg-surface/60">
      {/* header */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3.5">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-white">{t("sc.title")}</h3>
          {variant === "page" ? (
            <p className="mt-0.5 truncate text-xs text-slate-500">{t("sc.subtitle")}</p>
          ) : null}
        </div>
        {quotaMsgs?.quota != null ? (
          <span className="rounded-full border border-line bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-400">
            {tf("sc.quotaLeft", { n: Math.max(0, quotaMsgs.quota - quotaMsgs.used), total: quotaMsgs.quota })}
          </span>
        ) : null}
        <Button variant="ghost" size="sm" onClick={() => void startNew()} title={t("sc.newConversation")}>
          <MessageCirclePlus className="h-3.5 w-3.5" />
          <span className="sr-only">{t("sc.newConversation")}</span>
        </Button>
      </div>

      {/* banner */}
      {banner ? (
        <div
          className={cn(
            "mx-4 mt-3 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed",
            banner.tone === "warn" && "border-amber-400/30 bg-amber-400/10 text-amber-200",
            banner.tone === "info" && "border-indigo-400/30 bg-indigo-400/10 text-indigo-200",
            banner.tone === "error" && "border-red-400/30 bg-red-400/10 text-red-200"
          )}
          role="status"
        >
          {banner.tone === "error" ? <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : null}
          <span>{tf(banner.key as never, banner.params ?? {})}</span>
        </div>
      ) : null}

      {/* messages */}
      <div
        ref={listRef}
        className={cn("flex flex-col gap-3 overflow-y-auto px-5 py-4", variant === "page" ? "max-h-[26rem]" : "max-h-72")}
      >
        {messages.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">{t("sc.subtitle")}</p>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={cn(
                "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                m.role === "user"
                  ? "self-end bg-accent/20 text-white"
                  : m.flagged
                    ? "self-start border border-amber-400/25 bg-amber-400/5 text-amber-100/90"
                    : "self-start border border-line bg-white/[0.03] text-slate-200"
              )}
            >
              <p dir="auto" className="whitespace-pre-wrap break-words">
                {displayContent(m, t)}
              </p>
            </div>
          ))
        )}
        {sending ? (
          <div className="self-start rounded-2xl border border-line bg-white/[0.03] px-4 py-2.5 text-sm text-slate-400">
            <span className="flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> {t("sc.thinking")}
            </span>
          </div>
        ) : null}
      </div>

      {/* disclaimer + composer */}
      <div className="border-t border-line px-5 py-3.5">
        <p className="mb-2 text-[11px] text-slate-500">{t("sc.disclaimer")}</p>
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value.slice(0, maxChars))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            rows={variant === "panel" ? 2 : 2}
            maxLength={maxChars}
            disabled={sending || locked}
            placeholder={locked ? t("sc.conversationEscalated") : t("sc.placeholder")}
            className="max-h-32 min-h-11 flex-1 resize-y rounded-xl border border-line bg-white/[0.03] px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-50"
          />
          <Button onClick={() => void send()} disabled={sending || locked || !input.trim()} aria-label={t("sc.send")}>
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUpCircle className="h-4 w-4" />}
            <span className="sr-only">{t("sc.send")}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
