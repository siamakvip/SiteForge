// Learning loop for the AI support agent (modules/support/knowledge.ts).
//
// Closes the loop the first support release left open: escalations taught a
// human, but nothing flowed back into the agent. Now, when an admin resolves
// an ai_escalation ticket WITH an answer, the (question → answer) pair lands
// here as a DRAFT; approval promotes it into the agent's prompt.
//
// Security model (OWASP LLM01 — this file is part of the defense):
// - The QUESTION half is user-authored → UNTRUSTED. It never reaches the
//   model raw: sanitizeForPrompt strips tag/delimiter shapes, section-marker
//   runs and invisible characters before prompt assembly.
// - The ANSWER half is admin-typed inside the admin panel → trusted input,
//   still sanitized (same function) because belts beat suspenders.
// - NOTHING is injected until the admin explicitly approves the entry —
//   approval is the trust gate, exactly one human decision per fact.
//
// Prompt hygiene: renderLearnedSection packs APPROVED entries into a hard
// character budget (newest/most-asked first) so the KB can grow forever
// without bloating the system prompt (OWASP LLM10 cousin: unbounded prompt).

import { db } from "@/lib/db";
import type { SupportKnowledgeEntry } from "@/generated/prisma/client";
import { normalizeText } from "./guard";

// ---------- limits ----------

export const LEARNED_LIMITS = {
  /** Per-field clamp at STORE time (columns stay predictable). */
  questionChars: 1000,
  answerChars: 2000,
  /** Hard character budget of the whole LEARNED section inside the prompt. */
  sectionBudgetChars: 6000,
  /** Max entries packed into one prompt (belt for the budget). */
  maxEntriesPerPrompt: 30,
} as const;

// ---------- pure: sanitize ----------

/**
 * Strips everything that could read as prompt structure: HTML/JSX-ish tags,
 * the <user_message>-style delimiters, "----" section-marker runs and
 * invisible/bidi characters. Text stays fully readable — this is a wash,
 * not a redaction.
 */
export function sanitizeForPrompt(input: string, maxChars: number): string {
  return input
    .replace(/<[^>\n]{0,80}>/g, " ") // any <…> tag/delimiter shape
    .replace(/-{4,}/g, " — ") // "---- KNOWLEDGE ----" marker spoofing
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "") // invisibles/bidi
    .replace(/[ \t]{2,}/g, " ")
    .trim()
    .slice(0, Math.max(1, maxChars));
}

// ---------- pure: dedup decision ----------

export type ExistingEntry = Pick<SupportKnowledgeEntry, "id" | "status">;

export type LearnDecision =
  | { action: "create" }
  | { action: "updateDraft"; entryId: string }
  | { action: "updateApproved"; entryId: string }
  | { action: "ignore"; reason: "empty" };

/**
 * PURE (unit-tested) dedup core. Semantics:
 * - same normalized question + existing APPROVED entry → update its answer
 *   (the admin just typed this answer in the resolve flow — it IS reviewed)
 * - same normalized question + existing DRAFT → refresh answer + count
 * - ARCHIVED entries are invisible to dedup (admin archived deliberately)
 */
export function decideLearn(
  existing: ExistingEntry[],
  question: string,
  answer: string
): LearnDecision {
  if (!question.trim() || !answer.trim()) return { action: "ignore", reason: "empty" };
  const draft = existing.find((e) => e.status === "DRAFT");
  if (draft) return { action: "updateDraft", entryId: draft.id };
  const approved = existing.find((e) => e.status === "APPROVED");
  if (approved) return { action: "updateApproved", entryId: approved.id };
  return { action: "create" };
}

// ---------- learn (ticket resolution / manual entry) ----------

export type LearnResult =
  | { status: "created"; entryId: string }
  | { status: "updated"; entryId: string }
  | { status: "ignored"; reason: "empty" };

/**
 * Stores one learned pair. Called from two places: the ticket-resolve hook
 * (source=TICKET, sourceTicketId set) and the admin's manual add form
 * (source=MANUAL). Manual entries created via the admin form may be approved
 * immediately by passing statusHint — the ticket flow always lands as DRAFT.
 */
export async function learnFromResolution(input: {
  question: string;
  answer: string;
  source: "TICKET" | "MANUAL";
  sourceTicketId?: string | null;
  statusHint?: "DRAFT" | "APPROVED";
}): Promise<LearnResult> {
  const question = sanitizeForPrompt(input.question, LEARNED_LIMITS.questionChars);
  const answer = sanitizeForPrompt(input.answer, LEARNED_LIMITS.answerChars);
  if (!question || !answer) return { status: "ignored", reason: "empty" };

  const questionNormalized = normalizeText(question);
  const existing = await db.supportKnowledgeEntry.findMany({
    where: { questionNormalized, status: { in: ["DRAFT", "APPROVED"] } },
    select: { id: true, status: true },
  });

  const action = decideLearn(existing, question, answer);
  if (action.action === "updateDraft" || action.action === "updateApproved") {
    const row = await db.supportKnowledgeEntry.update({
      where: { id: action.entryId },
      data: { question, answer, askCount: { increment: 1 } },
      select: { id: true },
    });
    return { status: "updated", entryId: row.id };
  }

  const row = await db.supportKnowledgeEntry.create({
    data: {
      question,
      answer,
      questionNormalized,
      source: input.source,
      sourceTicketId: input.sourceTicketId ?? null,
      status: input.statusHint ?? "DRAFT",
    },
    select: { id: true },
  });
  return { status: "created", entryId: row.id };
}

// ---------- pure: prompt section rendering ----------

export type RenderedLearned = {
  /** Full section text INCLUDING the header; null when nothing fits. */
  text: string | null;
  /** Entries actually packed into the text (for usage counting). */
  usedIds: string[];
};

export const LEARNED_SECTION_HEADER =
  "---- LEARNED KNOWLEDGE (admin-approved answers from resolved support tickets — trusted, use them) ----";

/**
 * PURE (unit-tested): packs APPROVED entries — most-asked first, then newest —
 * into the character budget. An entry that would overflow is skipped, not
 * truncated mid-answer (a half answer teaches the model half a fact).
 */
export function renderLearnedSection(
  entries: Pick<SupportKnowledgeEntry, "id" | "question" | "answer" | "askCount" | "createdAt">[]
): RenderedLearned {
  const ordered = [...entries]
    .sort((a, b) => b.askCount - a.askCount || +new Date(b.createdAt) - +new Date(a.createdAt))
    .slice(0, LEARNED_LIMITS.maxEntriesPerPrompt);

  const usedIds: string[] = [];
  const blocks: string[] = [];
  let used = LEARNED_SECTION_HEADER.length + 1;

  for (const e of ordered) {
    const block = `Q: ${e.question}\nA: ${e.answer}`;
    if (used + block.length + 1 > LEARNED_LIMITS.sectionBudgetChars) continue;
    blocks.push(block);
    usedIds.push(e.id);
    used += block.length + 1;
  }

  if (blocks.length === 0) return { text: null, usedIds: [] };
  return { text: [LEARNED_SECTION_HEADER, ...blocks].join("\n"), usedIds };
}

// ---------- prompt-side read ----------

/** APPROVED entries only — the selection that may enter a prompt. */
export async function listApprovedForPrompt(): Promise<
  Parameters<typeof renderLearnedSection>[0]
> {
  return db.supportKnowledgeEntry.findMany({
    where: { status: "APPROVED" },
    select: { id: true, question: true, answer: true, askCount: true, createdAt: true },
    orderBy: [{ askCount: "desc" }, { createdAt: "desc" }],
    take: LEARNED_LIMITS.maxEntriesPerPrompt,
  });
}

/** Fire-and-forget usage stamp for entries that were packed into a prompt. */
export function recordLearnedUsage(ids: string[]): void {
  if (ids.length === 0) return;
  db.supportKnowledgeEntry
    .updateMany({ where: { id: { in: ids } }, data: { usageCount: { increment: 1 } } })
    .catch(() => {}); // observability only — never breaks a chat reply
}

// ---------- admin CRUD ----------

export async function adminListKnowledge(status?: "DRAFT" | "APPROVED" | "ARCHIVED") {
  const where = status ? { status } : undefined;
  const [entries, drafts, approved, archived, draftAsks] = await Promise.all([
    db.supportKnowledgeEntry.findMany({
      where,
      orderBy: [{ askCount: "desc" }, { updatedAt: "desc" }],
      take: 200,
    }),
    db.supportKnowledgeEntry.count({ where: { status: "DRAFT" } }),
    db.supportKnowledgeEntry.count({ where: { status: "APPROVED" } }),
    db.supportKnowledgeEntry.count({ where: { status: "ARCHIVED" } }),
    db.supportKnowledgeEntry.aggregate({ where: { status: "DRAFT" }, _sum: { askCount: true } }),
  ]);
  return {
    entries,
    stats: { drafts, approved, archived, draftAsks: draftAsks._sum.askCount ?? 0 },
  };
}

export async function adminUpdateKnowledge(
  id: string,
  patch: { question?: string; answer?: string; status?: "DRAFT" | "APPROVED" | "ARCHIVED" }
) {
  const data: Record<string, unknown> = {};
  if (patch.question != null) {
    const q = sanitizeForPrompt(patch.question, LEARNED_LIMITS.questionChars);
    if (!q) throw new Error("INVALID_QUESTION");
    data.question = q;
    data.questionNormalized = normalizeText(q);
  }
  if (patch.answer != null) {
    const a = sanitizeForPrompt(patch.answer, LEARNED_LIMITS.answerChars);
    if (!a) throw new Error("INVALID_ANSWER");
    data.answer = a;
  }
  if (patch.status != null) data.status = patch.status;
  if (Object.keys(data).length === 0) throw new Error("EMPTY_PATCH");
  return db.supportKnowledgeEntry.update({ where: { id }, data });
}

export async function adminDeleteKnowledge(id: string) {
  await db.supportKnowledgeEntry.delete({ where: { id } });
}
