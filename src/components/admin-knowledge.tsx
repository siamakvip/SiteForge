"use client";

// Admin AI-knowledge panel (learning loop UI). Drafts come from resolved
// ai_escalation tickets; approval is the single trust gate that promotes an
// entry into the support agent's prompt. Manual adds are approved instantly
// (the admin authored the answer in the same action).

import { useCallback, useEffect, useState } from "react";
import { BookOpen, Check, ChevronDown, Loader2, Pencil, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type KnowledgeEntry = {
  id: string;
  question: string;
  answer: string;
  source: "TICKET" | "MANUAL";
  status: "DRAFT" | "APPROVED" | "ARCHIVED";
  sourceTicketId: string | null;
  askCount: number;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
};

type KnowledgeResponse = {
  entries: KnowledgeEntry[];
  stats: { drafts: number; approved: number; archived: number; draftAsks: number };
};

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  APPROVED: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
  ARCHIVED: "border-line text-slate-500",
};

type StatusFilter = "" | "DRAFT" | "APPROVED" | "ARCHIVED";

export function AdminKnowledgePanel() {
  const [data, setData] = useState<KnowledgeResponse | null>(null);
  const [filter, setFilter] = useState<StatusFilter>("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editQuestion, setEditQuestion] = useState("");
  const [editAnswer, setEditAnswer] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [newQuestion, setNewQuestion] = useState("");
  const [newAnswer, setNewAnswer] = useState("");
  const [addError, setAddError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const qs = filter ? `?status=${filter}` : "";
      const res = await fetch(`/api/admin/support-knowledge${qs}`);
      const json = (await res.json().catch(() => null)) as KnowledgeResponse | null;
      if (res.ok && json) setData(json);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  async function patchEntry(id: string, patch: Record<string, unknown>) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/support-knowledge/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        setEditingId(null);
        await load();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function deleteEntry(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/support-knowledge/${id}`, { method: "DELETE" });
      if (res.ok) await load();
    } finally {
      setBusyId(null);
    }
  }

  async function addEntry() {
    setAddError(null);
    if (!newQuestion.trim() || !newAnswer.trim()) {
      setAddError("Question and answer are both required.");
      return;
    }
    const res = await fetch("/api/admin/support-knowledge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: newQuestion, answer: newAnswer }),
    });
    if (res.ok) {
      setNewQuestion("");
      setNewAnswer("");
      setAddOpen(false);
      setFilter("");
      await load();
    } else {
      setAddError("Could not save the entry.");
    }
  }

  function startEdit(e: KnowledgeEntry) {
    setEditingId(e.id);
    setEditQuestion(e.question);
    setEditAnswer(e.answer);
  }

  const stats = data?.stats;

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-amber-300">
          {stats?.drafts ?? 0} drafts waiting
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/[0.03] px-3 py-1 text-slate-400">
          {stats?.draftAsks ?? 0} total asks behind drafts
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 py-1 text-emerald-300">
          {stats?.approved ?? 0} in use
        </span>
        {stats?.archived ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/[0.03] px-3 py-1 text-slate-500">
            {stats.archived} archived
          </span>
        ) : null}
        <span className="ms-auto inline-flex items-center gap-2">
          <Button variant="outline" onClick={() => setAddOpen((v) => !v)}>
            <Plus className="h-3.5 w-3.5" /> Add manually
          </Button>
          <Button variant="ghost" onClick={() => void load()} aria-label="Refresh">
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </span>
      </div>

      {/* Manual add form */}
      {addOpen ? (
        <div className="space-y-3 rounded-2xl border border-line bg-surface/60 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Teach the agent a new fact — it is approved the moment you save it
          </p>
          <textarea
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            placeholder="Question, e.g. How do I connect a custom domain?"
            rows={2}
            className="w-full resize-y rounded-xl border border-line bg-black/30 px-4 py-3 text-sm text-slate-200 placeholder:text-slate-600 focus:border-accent/50 focus:outline-none"
          />
          <textarea
            value={newAnswer}
            onChange={(e) => setNewAnswer(e.target.value)}
            placeholder="The answer the agent should give (it will answer in the user's language)."
            rows={4}
            className="w-full resize-y rounded-xl border border-line bg-black/30 px-4 py-3 text-sm text-slate-200 placeholder:text-slate-600 focus:border-accent/50 focus:outline-none"
          />
          {addError ? <p className="text-xs text-red-400">{addError}</p> : null}
          <div className="flex items-center gap-2">
            <Button variant="primary" onClick={() => void addEntry()}>
              <Check className="h-3.5 w-3.5" /> Save &amp; approve
            </Button>
            <Button variant="ghost" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {/* Filter tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "" as StatusFilter, label: "All" },
          { key: "DRAFT" as StatusFilter, label: "Drafts" },
          { key: "APPROVED" as StatusFilter, label: "Approved" },
          { key: "ARCHIVED" as StatusFilter, label: "Archived" },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            aria-pressed={filter === f.key}
            className={cn(
              "rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors",
              filter === f.key
                ? "border-accent/50 bg-accent/15 text-indigo-200"
                : "border-line bg-white/[0.03] text-slate-400 hover:text-white"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </p>
      ) : !data || data.entries.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface/60 px-6 py-12 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-slate-600" />
          <p className="mt-3 text-sm text-slate-500">
            Nothing learned yet. Resolve an AI-escalation ticket with an answer — the question +
            your answer will show up here as a draft.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.entries.map((e) => (
            <div key={e.id} className="rounded-2xl border border-line bg-surface/60 px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className={cn("rounded-full border", STATUS_STYLES[e.status])}>{e.status}</Badge>
                {e.source === "TICKET" ? (
                  <Badge className="rounded-full border border-indigo-400/40 bg-indigo-400/10 text-indigo-300">
                    from ticket
                  </Badge>
                ) : (
                  <Badge className="rounded-full border border-line text-slate-500">manual</Badge>
                )}
                {e.status === "DRAFT" && e.askCount > 1 ? (
                  <Badge className="rounded-full border border-amber-400/40 bg-amber-400/10 text-amber-300">
                    asked {e.askCount}×
                  </Badge>
                ) : null}
                {e.status === "APPROVED" ? (
                  <Badge className="rounded-full border border-line text-slate-500">
                    served {e.usageCount}×
                  </Badge>
                ) : null}
                <span className="ms-auto text-[11px] text-slate-600">
                  {new Date(e.updatedAt).toLocaleString("en-GB")}
                </span>
              </div>

              {editingId === e.id ? (
                <div className="mt-3 space-y-2">
                  <textarea
                    value={editQuestion}
                    onChange={(ev) => setEditQuestion(ev.target.value)}
                    rows={2}
                    className="w-full resize-y rounded-xl border border-line bg-black/30 px-4 py-2.5 text-sm text-slate-200 focus:border-accent/50 focus:outline-none"
                  />
                  <textarea
                    value={editAnswer}
                    onChange={(ev) => setEditAnswer(ev.target.value)}
                    rows={4}
                    className="w-full resize-y rounded-xl border border-line bg-black/30 px-4 py-2.5 text-sm text-slate-200 focus:border-accent/50 focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      disabled={busyId === e.id}
                      onClick={() => void patchEntry(e.id, { question: editQuestion, answer: editAnswer })}
                    >
                      <Check className="h-3.5 w-3.5" /> Save
                    </Button>
                    <Button variant="ghost" onClick={() => setEditingId(null)}>
                      <X className="h-3.5 w-3.5" /> Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 space-y-1.5">
                  <p className="text-sm font-medium text-white">
                    <span className="text-slate-500">Q: </span>
                    {e.question}
                  </p>
                  <p className="whitespace-pre-wrap text-sm text-slate-300">
                    <span className="text-slate-500">A: </span>
                    {e.answer}
                  </p>
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {e.status === "DRAFT" ? (
                  <Button
                    variant="primary"
                    disabled={busyId === e.id || editingId === e.id}
                    onClick={() => void patchEntry(e.id, { status: "APPROVED" })}
                  >
                    <Check className="h-3.5 w-3.5" /> Approve &amp; teach
                  </Button>
                ) : null}
                {e.status === "ARCHIVED" ? (
                  <Button
                    variant="outline"
                    disabled={busyId === e.id}
                    onClick={() => void patchEntry(e.id, { status: "DRAFT" })}
                  >
                    Re-open
                  </Button>
                ) : null}
                <Button variant="outline" disabled={busyId === e.id} onClick={() => startEdit(e)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                {e.status !== "ARCHIVED" ? (
                  <Button
                    variant="outline"
                    disabled={busyId === e.id}
                    onClick={() => void patchEntry(e.id, { status: "ARCHIVED" })}
                  >
                    <ChevronDown className="h-3.5 w-3.5" /> Archive
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  disabled={busyId === e.id}
                  onClick={() => void deleteEntry(e.id)}
                  className="text-red-400 hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
