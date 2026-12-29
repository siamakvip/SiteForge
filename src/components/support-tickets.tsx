"use client";

// User-facing support surface: register a ticket (subject + message, with an
// optional related site) and track the ones already submitted. Admins handle
// them in /admin/tickets — statuses here are read-only for the user.

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Loader2, Plus } from "lucide-react";
import { makeT, makeTf } from "@/i18n/client";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type TicketRow = {
  id: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  site: { id: string; name: string } | null;
};

const STATUS_STYLES: Record<string, string> = {
  OPEN: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  IN_PROGRESS: "border-indigo-400/40 bg-indigo-400/10 text-indigo-300",
  RESOLVED: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
};

export function SupportTickets({
  locale,
  sites,
}: {
  locale: string;
  sites: { id: string; name: string }[];
}) {
  const t = makeT(locale);
  const tf = makeTf(locale);
  const { toast } = useToast();
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [siteId, setSiteId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/support/tickets");
      const data = (await res.json().catch(() => null)) as { tickets?: TicketRow[] } | null;
      if (res.ok && data) setTickets(data.tickets ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit() {
    if (subject.trim().length < 3 || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: subject.trim(), message: message.trim(), siteId: siteId || undefined }),
      });
      if (res.ok) {
        toast({ title: t("common.success"), description: t("tk.createdToast"), variant: "success" });
        setSubject("");
        setMessage("");
        setSiteId("");
        setFormOpen(false);
        await load();
        listRef.current?.scrollTo({ top: 0 });
      } else {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        toast({ title: t("common.error"), description: data.error ?? t("auth.err.generic"), variant: "error" });
      }
    } finally {
      setSubmitting(false);
    }
  }

  const statusLabel = (status: string) =>
    status === "OPEN" ? t("tk.statusOpen") : status === "IN_PROGRESS" ? t("tk.statusInProgress") : t("tk.statusResolved");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{t("tk.title")}</h1>
          <p className="mt-1.5 text-sm text-slate-400">{t("tk.subtitle")}</p>
        </div>
        <Button type="button" onClick={() => setFormOpen((v) => !v)} aria-expanded={formOpen}>
          <Plus className="h-4 w-4" />
          {t("tk.new")}
        </Button>
      </div>

      {formOpen ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
          className="space-y-4 rounded-2xl border border-line bg-surface/60 p-5"
        >
          <div className="space-y-1.5">
            <Label htmlFor="tk-subject" className="text-xs text-slate-400">{t("tk.subject")}</Label>
            <Input
              id="tk-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value.slice(0, 140))}
              maxLength={140}
              className="h-10 bg-white/[0.03]"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tk-site" className="text-xs text-slate-400">{t("tk.relatedSite")}</Label>
            <select
              id="tk-site"
              value={siteId}
              onChange={(e) => setSiteId(e.target.value)}
              className="h-10 w-full rounded-xl border border-line bg-white/[0.03] px-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
            >
              <option value="" className="bg-slate-900">{t("tk.noSite")}</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id} className="bg-slate-900">
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tk-message" className="text-xs text-slate-400">{t("tk.message")}</Label>
            <textarea
              id="tk-message"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
              placeholder={t("tk.messagePlaceholder")}
              className="w-full rounded-xl border border-line bg-white/[0.03] p-3 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/30"
            />
            <p className="text-[10px] text-slate-500">{tf("tk.messageCount", { n: message.length })}</p>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={submitting || subject.trim().length < 3}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {t("tk.submit")}
            </Button>
          </div>
        </form>
      ) : null}

      <div ref={listRef} className="space-y-3">
        {loading ? (
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> {t("common.loading")}
          </p>
        ) : tickets.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface/60 px-6 py-12 text-center text-sm text-slate-500">
            {t("tk.empty")}
          </div>
        ) : (
          tickets.map((tk) => (
            <div key={tk.id} className="overflow-hidden rounded-2xl border border-line bg-surface/60">
              <button
                type="button"
                onClick={() => setExpanded(expanded === tk.id ? null : tk.id)}
                aria-expanded={expanded === tk.id}
                className="flex w-full flex-wrap items-center gap-3 px-5 py-4 text-start transition-colors hover:bg-white/[0.02]"
              >
                <span className={cn("rounded-full border px-2.5 py-1 text-[10px] font-semibold", STATUS_STYLES[tk.status] ?? "border-line text-slate-400")}>
                  {statusLabel(tk.status)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-white">{tk.subject}</span>
                  <span className="mt-0.5 block truncate text-xs text-slate-500">
                    {new Date(tk.createdAt).toLocaleString(locale === "fa" ? "fa-IR" : "en-GB")}
                    {tk.site ? ` · ${tk.site.name}` : ""}
                  </span>
                </span>
                <ChevronDown className={cn("h-4 w-4 shrink-0 text-slate-500 transition-transform", expanded === tk.id && "rotate-180")} />
              </button>
              {expanded === tk.id && tk.message ? (
                <div className="border-t border-line px-5 py-4">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-300">{tk.message}</p>
                </div>
              ) : null}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
