// Support insights (admin analytics for the agentic support desk).
//
// The admin needs three questions answered without poking around raw tables:
//   1. VOLUME & COST  — how many conversations/tickets, how were they handled
//      (AI answered vs escalated vs abuse-locked), how many support tokens?
//   2. LOAD ON ME    — how many escalations are still OPEN waiting for the
//      admin, and how many were resolved (and taught the agent)?
//   3. RECURRING ISSUES — the same problem keeps escalating: which topics?
//      Surfaced as exact-repeat clusters + keyword frequency so the admin can
//      fix the root cause (or approve the matching knowledge draft).
//
// Structure: `computeSupportInsights` is a PURE function over raw rows (unit-
// tested); `loadSupportInsights` is the thin Prisma loader. Window: last
// WINDOW_DAYS days for activity metrics; all-time for knowledge + open state.

import { db } from "@/lib/db";
import { normalizeText } from "@/modules/support/guard";

export const INSIGHT_WINDOW_DAYS = 30;
export const INSIGHT_TREND_DAYS = 14;

// ---------- row shapes (what the loader feeds the pure core) ----------

export type TicketRow = {
  id: string;
  subject: string;
  status: string;
  resolution: string;
  createdAt: Date;
  contextJson: unknown; // parsed jsonb or null
};

export type ConversationRow = {
  id: string;
  status: string;
  injectionStrikes: number;
  createdAt: Date;
};

export type MessageRow = {
  conversationId: string;
  role: string;
  flagged: boolean;
  inputTokens: number | null;
  outputTokens: number | null;
  createdAt: Date;
};

export type TokenRow = {
  userId: string | null;
  inputTokens: number;
  outputTokens: number;
  createdAt: Date;
};

export type KnowledgeRow = {
  id: string;
  status: string;
  askCount: number;
  usageCount: number;
  question: string;
  questionNormalized: string;
  sourceTicketId: string | null;
};

export type UserLabel = { id: string; name: string; email: string };

export type EscalationKind = "CANNOT_ANSWER" | "HUMAN_REQUESTED" | "ABUSE";

export type TopicCluster = {
  key: string; // normalized repeated-question key (or "keyword:X")
  label: string; // representative question text
  count: number;
  sampleTicketIds: string[]; // up to 3, newest first
  draftEntryId: string | null; // matching knowledge draft, if one exists
};
export type DayPoint = {
  day: string; // "MM-DD"
  conversations: number;
  escalations: number;
  tokens: number;
};

export type SupportInsights = {
  windowDays: number;
  generatedAt: string;
  conversations: {
    total: number; // started inside the window
    active: number; // still ACTIVE (all-time — live state)
    escalated: number; // ESCALATED (all-time)
    avgMessagesPerConversation: number;
  };
  messages: {
    userMessages: number;
    aiAnswers: number;
    flagged: number; // injection/refusal/redaction rows
    answeredRatePct: number; // aiAnswers / userMessages
  };
  escalations: {
    total: number; // ai_escalation tickets in the window
    open: number; // still OPEN or IN_PROGRESS
    resolved: number;
    resolvedWithAnswer: number; // resolution text non-empty → taught agent
    regularTickets: number; // platform tickets WITHOUT the ai_escalation source
    byKind: Record<EscalationKind, number>;
    answeredWithoutAiPct: number; // escalations / started conversations
  };
  tokens: {
    input: number;
    output: number;
    total: number;
    avgPerAnswer: number;
    topUsers: { userId: string; label: string; total: number }[];
  };
  abuse: {
    conversationsWithStrikes: number;
    lockedConversations: number; // strikes >= 3
    abuseTickets: number;
  };
  knowledge: {
    drafts: number;
    approved: number;
    archived: number;
    topDrafts: { id: string; question: string; askCount: number; usageCount: number }[];
  };
  topics: {
    repeatedQuestions: TopicCluster[]; // same/similar question escalated >= 2×
    keywordClusters: TopicCluster[]; // questions sharing a keyword >= 2×
    keywords: { word: string; count: number }[]; // top 10 terms across escalations
  };
  trend: DayPoint[]; // last INSIGHT_TREND_DAYS days
};

// ---------- helpers ----------

type EscalationContext = {
  source?: string;
  kind?: string;
  transcript?: { role?: string; content?: string }[];
};

/** Last user question recorded in the escalation transcript (or null). */
export function lastUserQuestion(contextJson: unknown): string | null {
  if (!contextJson || typeof contextJson !== "object" || Array.isArray(contextJson)) return null;
  const ctx = contextJson as EscalationContext;
  if (!Array.isArray(ctx.transcript)) return null;
  for (let i = ctx.transcript.length - 1; i >= 0; i--) {
    const m = ctx.transcript[i];
    if (m?.role === "user" && typeof m.content === "string" && m.content.trim()) {
      return m.content.trim();
    }
  }
  return null;
}

export function escalationKind(contextJson: unknown): EscalationKind | null {
  if (!contextJson || typeof contextJson !== "object" || Array.isArray(contextJson)) return null;
  const ctx = contextJson as EscalationContext;
  if (ctx.source !== "ai_escalation") return null;
  return ctx.kind === "HUMAN_REQUESTED" || ctx.kind === "ABUSE" ? ctx.kind : "CANNOT_ANSWER";
}

// A small curated stop-word list (fa + en). Persian stop words dominate
// escalation questions; English covers the mixed-language usage. Kept small
// and explicit — extend as real traffic shows noise.
const STOP_WORDS = new Set([
  // English
  "the","a","an","and","or","but","if","then","else","when","what","which","who","whom","how",
  "why","where","is","are","was","were","be","been","being","do","does","did","have","has","had",
  "will","would","can","could","should","shall","may","might","must","for","from","with","without",
  "about","into","over","after","before","this","that","these","those","it","its","in","on","of",
  "to","at","by","as","not","no","yes","my","our","your","their","i","you","he","she","we","they",
  "me","him","them","please","there","here","get","got","just","very","so","up","out","all","any",
  "some","more","most","also","because","site","website",
  // Persian (not normalized — checked against the RAW question too)
  "از","به","با","که","این","آن","برای","روی","در","است","هست","بود","شد","کند","کنم","می","را",
  "و","یا","اما","اگر","چون","وقتی","چه","کی","چرا","کجا","چطور","چگونه","هر","هم","باید","نمی",
  "نه","بله","خب","لطفا","لطفاً","یک","دو","میخوام","می‌خوام","میخواهم","می‌خواهم","دارم","داره",
  "سایت","صفحه","مشکل","توی","رو","پس","دیگه","دیگر","فقط","الان","بعد","قبل","بین","تا","همه",
  "چیزی","چی","خودش","خودم","شما","ما","من","تو","اون","ها","های","هایی","جای","سپاس","ممنون",
  "سلام","درست","نشد","میشه","می‌شه","نمی‌شه","بشه","کرده","شده","بده","بد","خوب","خیلی",
  "کنید","کنه","کردم","کردی","کرد","دارید","داشت","دارن","بزنید","بگیرید","بریم","بشه","نمیشه",
  "وصل","حالا","وقت","دوستان","راهنمایی","تنظیم","چیکار","کدوم","چند","کامل","اصلا","باز","ببینم",
]);

const MIN_TOKEN_LEN = 3;
const MAX_TOPIC_SAMPLE = 3;
const MAX_KEYWORDS = 10;
const MAX_REPEATS = 8;
const MAX_TOP_DRAFTS = 5;
const MAX_TOP_USERS = 5;

/** Keyword tokens of a question: normalized text split, stop words dropped. */
export function topicKeywords(question: string): string[] {
  const raw = question.replace(/[|\\/<>(){}\[\]#*"'+~^!?,.;:؟!?]/g, " ");
  const out: string[] = [];
  for (const token of raw.toLowerCase().split(/\s+/)) {
    const w = token.replace(/[^\p{L}\p{N}]/gu, "");
    if (w.length < MIN_TOKEN_LEN) continue;
    if (STOP_WORDS.has(w)) continue;
    if (STOP_WORDS.has(token)) continue;
    out.push(w);
  }
  return [...new Set(out)];
}

function dayKey(d: Date): string {
  return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// ---------- pure core ----------

export function computeSupportInsights(input: {
  now: Date;
  windowStart: Date;
  trendStart: Date;
  tickets: TicketRow[];
  conversations: ConversationRow[];
  messages: MessageRow[];
  supportTokens: TokenRow[];
  knowledge: KnowledgeRow[];
  users: UserLabel[];
}): SupportInsights {
  const { now, windowStart, trendStart, tickets, conversations, messages, supportTokens, knowledge, users } = input;

  const inWindow = (d: Date) => d >= windowStart;
  const inTrend = (d: Date) => d >= trendStart;

  // --- tickets: split AI escalations vs regular support tickets ---
  const escalations = tickets.filter((t) => escalationKind(t.contextJson) !== null);
  const escInWindow = escalations.filter((t) => inWindow(t.createdAt));
  const regularTicketsCount = tickets.length - escalations.length;

  const byKind: Record<EscalationKind, number> = { CANNOT_ANSWER: 0, HUMAN_REQUESTED: 0, ABUSE: 0 };
  for (const t of escalations) {
    const k = escalationKind(t.contextJson)!;
    if (inWindow(t.createdAt)) byKind[k] += 1;
  }
  const regularTicketCount = tickets.length - escalations.length;

  const escOpen = escalations.filter((t) => t.status === "OPEN" || t.status === "IN_PROGRESS").length;
  const escResolved = escalations.filter((t) => t.status === "RESOLVED").length;
  const escResolvedWithAnswer = escalations.filter(
    (t) => t.status === "RESOLVED" && t.resolution.trim().length > 0
  ).length;

  // --- conversations ---
  const convInWindow = conversations.filter((c) => inWindow(c.createdAt));
  const escalatedConvs = conversations.filter((c) => c.status === "ESCALATED").length;
  const activeConvs = conversations.filter((c) => c.status === "ACTIVE").length;
  const convIds = new Set(conversations.map((c) => c.id));
  const convMsgs = messages.filter((m) => convIds.has(m.conversationId));
  const userMessagesInWindow = convMsgs.filter(
    (m) => m.role === "user" && inWindow(m.createdAt)
  ).length;
  const aiAnswersInWindow = convMsgs.filter(
    (m) => m.role === "assistant" && inWindow(m.createdAt)
  ).length;
  const flaggedInWindow = convMsgs.filter((m) => m.flagged && inWindow(m.createdAt)).length;
  const msgsInWindow = convMsgs.filter((m) => inWindow(m.createdAt)).length;

  // --- tokens (AiCall ledger, purpose="support") ---
  const tokenRowsInWindow = supportTokens.filter((r) => inWindow(r.createdAt));
  const tokensIn = tokenRowsInWindow.reduce((s, r) => s + r.inputTokens, 0);
  const tokensOut = tokenRowsInWindow.reduce((s, r) => s + r.outputTokens, 0);
  const tokensTotal = tokensIn + tokensOut;

  const perUser = new Map<string, number>();
  for (const r of tokenRowsInWindow) {
    if (!r.userId) continue;
    perUser.set(r.userId, (perUser.get(r.userId) ?? 0) + r.inputTokens + r.outputTokens);
  }
  const userById = new Map(users.map((u) => [u.id, u]));
  const topUsers = [...perUser.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_TOP_USERS)
    .map(([userId, total]) => {
      const u = userById.get(userId);
      return { userId, label: u ? `${u.name} (${u.email})` : userId, total };
    });

  // --- abuse ---
  const conversationsWithStrikes = conversations.filter((c) => c.injectionStrikes > 0).length;
  const lockedConversations = conversations.filter((c) => c.injectionStrikes >= 3).length;
  const abuseTickets = escalations.filter((t) => escalationKind(t.contextJson) === "ABUSE").length;

  // --- knowledge ---
  const drafts = knowledge.filter((k) => k.status === "DRAFT");
  const topDrafts = [...drafts]
    .sort((a, b) => b.askCount - a.askCount)
    .slice(0, MAX_TOP_DRAFTS)
    .map((k) => ({ id: k.id, question: k.question, askCount: k.askCount, usageCount: k.usageCount }));

  // --- topics: repeated questions + keyword frequency ---
  // One entry per escalation: prefer the last user question (what actually
  // got escalated), fall back to the ticket subject. Drafted knowledge with
  // the same normalized key is linked so the admin can approve 1-click.
  const questionGroups = new Map<
    string,
    { count: number; label: string; ticketIds: string[]; draftEntryId: string | null }
  >();
  const keywordCounts = new Map<string, number>();
  // keyword → tickets whose question contains it (drives the keyword clusters)
  const keywordTickets = new Map<
    string,
    { ticketIds: string[]; draftIds: string[]; label: string }
  >();

  const draftByNorm = new Map<string, string>();
  for (const k of knowledge) {
    if (k.status !== "APPROVED" && k.status !== "DRAFT") continue;
    draftByNorm.set(normalizeText(k.questionNormalized).slice(0, 120), k.id);
  }

  for (const t of escalations) {
    const q = lastUserQuestion(t.contextJson) ?? t.subject;
    if (!q.trim()) continue;
    const key = normalizeText(q).slice(0, 120);
    const draftMatch = draftByNorm.get(key) ?? null;
    const group = questionGroups.get(key) ?? { count: 0, label: q, ticketIds: [], draftEntryId: null };
    group.count += 1;
    if (group.ticketIds.length < MAX_TOPIC_SAMPLE) group.ticketIds.unshift(t.id);
    if (!group.draftEntryId && draftMatch) group.draftEntryId = draftMatch;
    questionGroups.set(key, group);

    for (const w of topicKeywords(q)) {
      keywordCounts.set(w, (keywordCounts.get(w) ?? 0) + 1);
      const kw = keywordTickets.get(w) ?? { ticketIds: [], draftIds: [], label: q };
      if (kw.ticketIds.length < MAX_TOPIC_SAMPLE && !kw.ticketIds.includes(t.id)) kw.ticketIds.unshift(t.id);
      if (draftMatch && !kw.draftIds.includes(draftMatch)) kw.draftIds.push(draftMatch);
      keywordTickets.set(w, kw);
    }
  }

  const repeatedQuestions: TopicCluster[] = [...questionGroups.entries()]
    .filter(([, g]) => g.count >= 2)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, MAX_REPEATS)
    .map(([key, g]) => ({ key, label: g.label, count: g.count, sampleTicketIds: g.ticketIds, draftEntryId: g.draftEntryId }));

  // Keyword clusters: different wordings about the SAME thing (fa/en variants,
  // paraphrases) never exact-match, but they share content words. Grouping by
  // keyword with count >= 2 catches them; the representative question is the
  // most recent one. Exact repeats are preferred — a keyword cluster that is
  // fully contained in an exact-repeat cluster is redundant noise.
  const keywordClusters: TopicCluster[] = [...keywordTickets.entries()]
    .filter(([w, kw]) => keywordCounts.get(w)! >= 2)
    .sort((a, b) => (keywordCounts.get(b[0]) ?? 0) - (keywordCounts.get(a[0]) ?? 0))
    .slice(0, MAX_REPEATS)
    .map(([w, kw]) => ({
      key: `keyword:${w}`,
      label: kw.label,
      count: keywordCounts.get(w) ?? 0,
      sampleTicketIds: kw.ticketIds,
      draftEntryId: kw.draftIds[0] ?? null,
    }));

  const keywords = [...keywordCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_KEYWORDS)
    .map(([word, count]) => ({ word, count }));

  // --- trend (14 days) ---
  const trend: DayPoint[] = [];
  const escByDay = new Map<string, number>();
  for (const t of escalations) {
    if (!inTrend(t.createdAt)) continue;
    const k = dayKey(t.createdAt);
    escByDay.set(k, (escByDay.get(k) ?? 0) + 1);
  }
  const convByDay = new Map<string, number>();
  for (const c of conversations) {
    if (!inTrend(c.createdAt)) continue;
    const k = dayKey(c.createdAt);
    convByDay.set(k, (convByDay.get(k) ?? 0) + 1);
  }
  const tokensByDay = new Map<string, number>();
  for (const r of supportTokens) {
    if (!inTrend(r.createdAt)) continue;
    const k = dayKey(r.createdAt);
    tokensByDay.set(k, (tokensByDay.get(k) ?? 0) + r.inputTokens + r.outputTokens);
  }
  for (let i = INSIGHT_TREND_DAYS - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const k = dayKey(d);
    trend.push({
      day: k,
      conversations: convByDay.get(k) ?? 0,
      escalations: escByDay.get(k) ?? 0,
      tokens: tokensByDay.get(k) ?? 0,
    });
  }

  return {
    windowDays: INSIGHT_WINDOW_DAYS,
    generatedAt: now.toISOString(),
    conversations: {
      total: convInWindow.length,
      active: activeConvs,
      escalated: escalatedConvs,
      avgMessagesPerConversation:
        convInWindow.length === 0
          ? 0
          : Math.round((msgsInWindow / convInWindow.length) * 10) / 10,
    },
    messages: {
      userMessages: userMessagesInWindow,
      aiAnswers: aiAnswersInWindow,
      flagged: flaggedInWindow,
      answeredRatePct:
        userMessagesInWindow === 0
          ? 0
          : Math.round((aiAnswersInWindow / userMessagesInWindow) * 100),
    },
    escalations: {
      total: escInWindow.length,
      open: escOpen,
      resolved: escResolved,
      resolvedWithAnswer: escResolvedWithAnswer,
      regularTickets: regularTicketCount,
      byKind,
      answeredWithoutAiPct:
        convInWindow.length === 0 ? 0 : Math.round((escInWindow.length / convInWindow.length) * 100),
    },
    tokens: {
      input: tokensIn,
      output: tokensOut,
      total: tokensTotal,
      avgPerAnswer: aiAnswersInWindow === 0 ? 0 : Math.round(tokensTotal / aiAnswersInWindow),
      topUsers,
    },
    abuse: { conversationsWithStrikes, lockedConversations, abuseTickets },
    knowledge: {
      drafts: drafts.length,
      approved: knowledge.filter((k) => k.status === "APPROVED").length,
      archived: knowledge.filter((k) => k.status === "ARCHIVED").length,
      topDrafts,
    },
    topics: { repeatedQuestions, keywordClusters, keywords },
    trend,
  };
}

// ---------- loader ----------

export async function loadSupportInsights(): Promise<SupportInsights> {
  const now = new Date();
  const windowStart = new Date(now);
  windowStart.setDate(windowStart.getDate() - INSIGHT_WINDOW_DAYS);
  const trendStart = new Date(now);
  trendStart.setDate(trendStart.getDate() - INSIGHT_TREND_DAYS);

  const [tickets, conversations, messages, supportTokens, knowledge, users] = await Promise.all([
    db.supportTicket.findMany({
      select: { id: true, subject: true, status: true, resolution: true, createdAt: true, contextJson: true },
      orderBy: { createdAt: "desc" },
      take: 1000,
    }),
    db.supportConversation.findMany({
      select: { id: true, status: true, injectionStrikes: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 2000,
    }),
    db.supportMessage.findMany({
      select: { conversationId: true, role: true, flagged: true, inputTokens: true, outputTokens: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 5000,
    }),
    db.aiCall.findMany({
      where: { purpose: "support" },
      select: { userId: true, inputTokens: true, outputTokens: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 5000,
    }),
    db.supportKnowledgeEntry.findMany({
      select: { id: true, status: true, askCount: true, usageCount: true, question: true, questionNormalized: true, sourceTicketId: true },
      orderBy: { askCount: "desc" },
      take: 500,
    }),
    db.user.findMany({ select: { id: true, name: true, email: true } }),
  ]);

  return computeSupportInsights({
    now,
    windowStart,
    trendStart,
    tickets: tickets as TicketRow[],
    conversations: conversations as ConversationRow[],
    messages: messages as MessageRow[],
    supportTokens: supportTokens as TokenRow[],
    knowledge: knowledge as KnowledgeRow[],
    users: users as UserLabel[],
  });
}
