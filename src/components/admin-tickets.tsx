"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, Loader2, Mail, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type TicketRow = {
  id: string;
  subject: string;
  message: string;
  status: string;
  resolution?: string | null;
  source?: string;
  createdAt: string;
  updatedAt: string;
  user: { id: string; name: string; email: string };
  site: { id: string; name: string; slug: string } | null;
};

type TicketContext = {
  site?: { id: string; name: string; slug: string; status: string } | null;
  job?: { id: string; type: string; status: string; createdAt: string } | null;
  error?: { code?: string; message?: string } | null;
  phases?: { key: string; label: string; status: string }[] | null;
  log?: { ts: string; phase: string; msg: string }[] | null;
  ai?: { configured: boolean; model: string | null } | null;
  reportedBy?: { id: string; name: string; email: string } | null;
};

type TicketDetail = TicketRow & { context: TicketContext | null; contextJson?: unknown };

const STATUS_STYLES: Record<string, string> = {
  OPEN: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  IN_PROGRESS: "border-indigo-400/40 bg-indigo-400/10 text-indigo-300",
  RESOLVED: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
};

export function AdminTicketsPanel() {
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [openCount, setOpenCount] = useState(0);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [sourceFilter, setSourceFilter] = useState<"" | "ai" | "user">("");
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [detail, setDetail] = useState<TicketDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  // Learning loop: the admin's final answer for an AI escalation — resolving
  // with this text creates a DRAFT knowledge entry (/admin/knowledge).
  const [resolutionText, setResolutionText] = useState("");
  const [learnedNote, setLearnedNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (statusFilter) qs.set("status", statusFilter);
      if (sourceFilter) qs.set("source", sourceFilter);
      const res = await fetch(`/api/admin/tickets${qs.toString() ? `?${qs.toString()}` : ""}`);
      const data = (await res.json().catch(() => null)) as { tickets?: TicketRow[]; openCount?: number } | null;
      if (res.ok && data) {
        setTickets(data.tickets ?? []);
        setOpenCount(data.openCount ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, sourceFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  async function openTicket(id: string) {
    if (expanded === id) {
      setExpanded(null);
      setDetail(null);
      return;
    }
    setExpanded(id);
    setDetail(null);
    setResolutionText("");
    setLearnedNote(null);
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/admin/tickets/${id}`);
      const data = (await res.json().catch(() => null)) as { ticket?: TicketDetail } | null;
      if (res.ok && data?.ticket) {
        setDetail(data.ticket);
        setResolutionText(data.ticket.resolution ?? "");
      }
    } finally {
      setDetailLoading(false);
    }
  }

  async function setStatus(id: string, status: string) {
    setUpdating(true);
    setLearnedNote(null);
    try {
      const res = await fetch(`/api/admin/tickets/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          ...(detail?.source === "ai" && resolutionText.trim() ? { resolution: resolutionText.trim() } : {}),
        }),
      });
      const data = (await res.json().catch(() => null)) as { learned?: { status: string } | null } | null;
      if (res.ok && data?.learned) {
        setLearnedNote(
          data.learned.status === "created"
            ? "Saved to AI Knowledge as a draft — approve it in AI Knowledge to teach the agent."
            : "AI Knowledge draft updated (question already existed)."
        );
      }
      if (res.ok) await load();
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "", label: "All" },
          { key: "OPEN", label: "Open" },
          { key: "IN_PROGRESS", label: "In progress" },
          { key: "RESOLVED", label: "Resolved" },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setStatusFilter(f.key)}
            aria-pressed={statusFilter === f.key}
            className={cn(
              "rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors",
              statusFilter === f.key
                ? "border-accent/50 bg-accent/15 text-indigo-200"
                : "border-line bg-white/[0.03] text-slate-400 hover:text-white"
            )}
          >
            {f.label}
          </button>
        ))}
        {/* Source filter — AI escalations (need the admin's action) separable
            from user-reported tickets. */}
        <span className="mx-1 h-5 w-px bg-line" aria-hidden />
        {[
          { key: "" as const, label: "All sources" },
          { key: "user" as const, label: "User" },
          { key: "ai" as const, label: "AI escalations" },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setSourceFilter(f.key)}
            aria-pressed={sourceFilter === f.key}
            className={cn(
              "rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors",
              sourceFilter === f.key
                ? "border-accent/50 bg-accent/15 text-indigo-200"
                : "border-line bg-white/[0.03] text-slate-400 hover:text-white"
            )}
          >
            {f.label}
          </button>
        ))}
        <span className="ms-auto inline-flex items-center gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-amber-300">
            {openCount} open
          </span>
          <Button variant="ghost" onClick={() => void load()} aria-label="Refresh">
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </span>
      </div>

      {loading ? (
        <p className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </p>
      ) : tickets.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface/60 px-6 py-12 text-center text-sm text-slate-500">
          No tickets {statusFilter ? `with status “${statusFilter}”` : "yet"}.
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((tk) => (
            <div key={tk.id} className="overflow-hidden rounded-2xl border border-line bg-surface/60">
              <button
                type="button"
                onClick={() => void openTicket(tk.id)}
                aria-expanded={expanded === tk.id}
                className="flex w-full flex-wrap items-center gap-3 px-5 py-4 text-start transition-colors hover:bg-white/[0.02]"
              >
                <Badge className={cn("rounded-full border", STATUS_STYLES[tk.status] ?? "border-line text-slate-400")}>
                  {tk.status}
                </Badge>
                {tk.source === "ai" ? (
                  <Badge className="rounded-full border border-indigo-400/40 bg-indigo-400/10 text-indigo-300">
                    AI · needs review
                  </Badge>
                ) : null}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-white">{tk.subject}</span>
                  <span className="mt-0.5 block truncate text-xs text-slate-500">
                    {tk.user.name} ({tk.user.email})
                    {tk.site ? ` · ${tk.site.name}` : ""} · {new Date(tk.createdAt).toLocaleString("en-GB")}
                  </span>
                </span>
                <ChevronDown className={cn("h-4 w-4 shrink-0 text-slate-500 transition-transform", expanded === tk.id && "rotate-180")} />
              </button>

              {expanded === tk.id ? (
                <div className="border-t border-line px-5 py-4">
                  {detailLoading ? (
                    <p className="flex items-center gap-2 text-sm text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin" /> Loading…
                    </p>
                  ) : detail ? (
                    <div className="space-y-4">
                      {detail.message ? (
                        <p className="rounded-xl border border-line bg-white/[0.02] px-4 py-3 text-sm text-slate-300">
                          {detail.message}
                        </p>
                      ) : null}

                      {/* Learning loop: the admin's final answer. Resolving an
                          AI escalation WITH this answer creates a draft in
                          /admin/knowledge that teaches the agent. */}
                      {detail.source === "ai" ? (
                        <div className="space-y-2">
                          <label
                            htmlFor={`resolution-${detail.id}`}
                            className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
                          >
                            Final answer {detail.status === "RESOLVED" ? "(saved)" : "— resolving with an answer teaches the AI"}
                          </label>
                          <textarea
                            id={`resolution-${detail.id}`}
                            value={resolutionText}
                            onChange={(e) => setResolutionText(e.target.value)}
                            rows={3}
                            placeholder="The answer the support agent should give next time this question comes up…"
                            className="w-full resize-y rounded-xl border border-line bg-black/30 px-4 py-3 text-sm text-slate-200 placeholder:text-slate-600 focus:border-accent/50 focus:outline-none"
                          />
                          {learnedNote ? (
                            <p className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-xs text-emerald-300">
                              {learnedNote}
                            </p>
                          ) : null}
                        </div>
                      ) : null}

                      {/* Status controls */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs uppercase tracking-wider text-slate-500">Status:</span>
                        {["OPEN", "IN_PROGRESS", "RESOLVED"].map((s) => (
                          <Button
                            key={s}
                            variant={detail.status === s ? "primary" : "outline"}
                            disabled={updating || detail.status === s}
                            onClick={() => void setStatus(detail.id, s)}
                          >
                            {s === "OPEN" ? "Open" : s === "IN_PROGRESS" ? "In progress" : "Resolved"}
                          </Button>
                        ))}
                        {detail.user?.email ? (
                          <a
                            href={`mailto:${detail.user.email}?subject=${encodeURIComponent("Re: " + detail.subject)}`}
                            className="ms-auto inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
                          >
                            <Mail className="h-3.5 w-3.5" /> Reply by email
                          </a>
                        ) : null}
                      </div>

                      {/* Context snapshot */}
                      {detail.context ? (
                        <div className="space-y-3 rounded-xl border border-line bg-white/[0.02] p-4">
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Automatic context
                          </p>
                          <dl className="grid gap-x-6 gap-y-1.5 text-xs sm:grid-cols-2">
                            <dt className="text-slate-500">Reporter</dt>
                            <dd className="text-slate-300">{detail.context.reportedBy?.name} ({detail.context.reportedBy?.email})</dd>
                            <dt className="text-slate-500">Site</dt>
                            <dd className="text-slate-300">
                              {detail.context.site ? `${detail.context.site.name} /${detail.context.site.slug} (${detail.context.site.status})` : "—"}
                            </dd>
                            <dt className="text-slate-500">Job</dt>
                            <dd className="text-slate-300">
                              {detail.context.job ? `${detail.context.job.type} · ${detail.context.job.status}` : "—"}
                            </dd>
                            <dt className="text-slate-500">Error</dt>
                            <dd className="text-amber-300/90">
                              {detail.context.error?.code ? `${detail.context.error.code}${detail.context.error.message ? ` — ${detail.context.error.message}` : ""}` : "—"}
                            </dd>
                            <dt className="text-slate-500">AI provider</dt>
                            <dd className="text-slate-300">
                              {detail.context.ai?.configured ? `real API (${detail.context.ai.model ?? "unknown model"})` : "mock mode"}
                            </dd>
                          </dl>
                          {detail.context.phases ? (
                            <p className="text-xs text-slate-400">
                              Phases: {detail.context.phases.map((p) => `${p.key}:${p.status}`).join(" · ")}
                            </p>
                          ) : null}
                          {detail.context.log && detail.context.log.length > 0 ? (
                            <div className="max-h-48 overflow-y-auto rounded-lg border border-line bg-black/30 px-3 py-2 font-mono text-[11px] leading-relaxed text-slate-400">
                              {detail.context.log.map((entry, i) => (
                                <p key={i} className="whitespace-pre-wrap">
                                  <span className="text-slate-600">{new Date(entry.ts).toLocaleTimeString("en-GB")}</span>{" "}
                                  <span className="text-indigo-300/80">[{entry.phase}]</span> {entry.msg}
                                </p>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">Could not load ticket detail.</p>
                  )}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
