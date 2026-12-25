"use client";

// P3 (ENGINE-PIVOT) — the site widget inbox: contact-form submissions and
// newsletter subscribers collected by the injected widgets. Server-rendered
// page passes the initial data; this component owns the actions.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Trash2, Users } from "lucide-react";
import { makeT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";

export type InboxSubmission = {
  id: string;
  pageSlug: string | null;
  name: string;
  email: string;
  message: string;
  read: boolean;
  createdAt: string;
};

export type InboxSubscriber = {
  id: string;
  pageSlug: string | null;
  email: string;
  createdAt: string;
};

export function MessagesInbox({
  siteId,
  locale,
  initialSubmissions,
  initialSubscribers,
}: {
  siteId: string;
  locale: string;
  initialSubmissions: InboxSubmission[];
  initialSubscribers: InboxSubscriber[];
}) {
  const t = makeT(locale);
  const router = useRouter();
  const { toast } = useToast();
  const [tab, setTab] = useState<"messages" | "subscribers">("messages");
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [subscribers, setSubscribers] = useState(initialSubscribers);
  const [busy, setBusy] = useState(false);

  const unread = submissions.filter((s) => !s.read).length;
  const fmt = (iso: string) =>
    new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));

  async function act(fn: () => Promise<Response>, successKey?: Parameters<typeof t>[0]) {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fn();
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.ok) {
        if (successKey) toast({ title: t("common.success"), description: t(successKey), variant: "success" });
        router.refresh();
        return true;
      }
      toast({ title: t("common.error"), description: data.error ?? t("ib.err"), variant: "error" });
      return false;
    } finally {
      setBusy(false);
    }
  }

  const markRead = (id: string) =>
    act(
      () =>
        fetch(`/api/sites/${siteId}/messages`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: [id] }),
        }),
      "ib.updated"
    ).then((okRes) => {
      if (okRes) setSubmissions((prev) => prev.map((s) => (s.id === id ? { ...s, read: true } : s)));
    });

  const markAllRead = () =>
    act(
      () =>
        fetch(`/api/sites/${siteId}/messages`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ all: true }),
        }),
      "ib.updated"
    ).then((okRes) => {
      if (okRes) setSubmissions((prev) => prev.map((s) => ({ ...s, read: true })));
    });

  const deleteSubmission = (id: string) =>
    act(() => fetch(`/api/sites/${siteId}/messages?id=${id}`, { method: "DELETE" }), "ib.deleted").then((okRes) => {
      if (okRes) setSubmissions((prev) => prev.filter((s) => s.id !== id));
    });

  const deleteSubscriber = (id: string) =>
    act(() => fetch(`/api/sites/${siteId}/subscribers?id=${id}`, { method: "DELETE" }), "ib.deleted").then((okRes) => {
      if (okRes) setSubscribers((prev) => prev.filter((s) => s.id !== id));
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setTab("messages")}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium",
            tab === "messages" ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5"
          )}
        >
          <Mail className="h-4 w-4" />
          {t("ib.tabMessages")}
          {unread > 0 ? (
            <span className="rounded-full bg-indigo-500 px-2 py-0.5 text-xs font-semibold text-white">{unread}</span>
          ) : null}
        </button>
        <button
          onClick={() => setTab("subscribers")}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium",
            tab === "subscribers" ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5"
          )}
        >
          <Users className="h-4 w-4" />
          {t("ib.tabSubscribers")}
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-300">{subscribers.length}</span>
        </button>
        {tab === "messages" && unread > 0 ? (
          <Button variant="outline" size="sm" className="ms-auto" disabled={busy} onClick={markAllRead}>
            {t("ib.markAllRead")}
          </Button>
        ) : null}
      </div>

      {tab === "messages" ? (
        submissions.length === 0 ? (
          <EmptyState text={t("ib.emptyMessages")} />
        ) : (
          <ul className="space-y-3">
            {submissions.map((s) => (
              <li
                key={s.id}
                className={cn(
                  "rounded-2xl border p-4",
                  s.read ? "border-line bg-surface/60" : "border-indigo-400/40 bg-indigo-500/[0.06]"
                )}
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <strong className="text-white">{s.name}</strong>
                  <a href={`mailto:${s.email}`} className="text-indigo-300 hover:underline">
                    {s.email}
                  </a>
                  {s.pageSlug ? <span className="text-xs text-slate-500">/{s.pageSlug}</span> : null}
                  {!s.read ? (
                    <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-xs font-medium text-indigo-300">
                      {t("ib.unread")}
                    </span>
                  ) : null}
                  <span className="ms-auto text-xs text-slate-500">{fmt(s.createdAt)}</span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-300">{s.message}</p>
                <div className="mt-3 flex gap-2">
                  {!s.read ? (
                    <Button variant="outline" size="sm" disabled={busy} onClick={() => markRead(s.id)}>
                      {t("ib.markRead")}
                    </Button>
                  ) : null}
                  <Button variant="ghost" size="sm" disabled={busy} onClick={() => deleteSubmission(s.id)}>
                    <Trash2 className="h-4 w-4" />
                    {t("ib.delete")}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )
      ) : subscribers.length === 0 ? (
        <EmptyState text={t("ib.emptySubscribers")} />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface/60">
          {subscribers.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-4 text-sm">
              <span className="text-white">{s.email}</span>
              {s.pageSlug ? <span className="text-xs text-slate-500">/{s.pageSlug}</span> : null}
              <span className="ms-auto text-xs text-slate-500">{fmt(s.createdAt)}</span>
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => deleteSubscriber(s.id)}>
                <Trash2 className="h-4 w-4" />
                {t("ib.delete")}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface/60 p-10 text-center text-sm text-slate-400">{text}</div>
  );
}
