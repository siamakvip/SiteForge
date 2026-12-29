// Support agent orchestration (modules/support/service.ts).
//
// The FULL defensive pipeline for one user message. Order matters — cheapest
// and safest checks first, model call LAST, and the model is the ONLY step
// that costs tokens:
//
//   1. settings + usability        → transparent "disabled/unavailable"
//   2. conversation (ACTIVE only)  → escalated conversations are read-only
//   3. strike lock                 → 3 strikes = conversation closed + ABUSE ticket
//   4. hourly rate limit           → rolling 1h window (OWASP LLM10)
//   5. monthly quota (msg+tokens)  → per-plan budgets, hard stop
//   6. input clamp                 → Setting.supportMaxMsgChars
//   7. injection screen (layer 1)  → canned refusal, ZERO model tokens
//   8. repetition screen           → 3rd identical message refused, zero tokens
//   9. human-request screen        → deterministic escalation, zero tokens
//  10. model call (layer 2 prompt) → purpose="support", separate model
//  11. output screen (layer 3)     → redact secret/leak shapes
//  12. agent-flagged escalation    → SupportTicket + read-only conversation
//
// Every persisted row (user + assistant, flagged or not) is the user's
// support history and the admin's observability trail; AiCall rows (written
// by the gateway) are the cost ledger.

import { db } from "@/lib/db";
import { log } from "@/lib/logger";
import { chat, AiApiError } from "@/modules/ai-gateway";
import { getSystemSettings } from "@/modules/ai-gateway/config";
import { listPlans } from "@/modules/billing/billing-service";
import type { SupportConversation, SupportMessage } from "@/generated/prisma/client";
import {
  getSupportSettings,
  isSupportUsable,
  getEffectiveSupportLimits,
  getSupportUsage,
  getHourlyUsage,
  decideQuotaAllowed,
  SUPPORT_DEFAULTS,
} from "./config";
import { detectInjection, countIdenticalRepeats, screenOutput, detectHumanRequest, normalizeText } from "./guard";
import { defaultSystemPrompt, buildKnowledgeSection, buildSupportMessages, parseAgentReply } from "./agent";
import type { SupportCategory } from "./agent";
import {
  listApprovedForPrompt,
  renderLearnedSection,
  recordLearnedUsage,
} from "./knowledge";
import {
  ensureConversation,
  getConversationForUser,
  getDisplayConversation,
  getMessages,
  appendMessage,
  incrementStrikes,
  stampTitleIfEmpty,
  ConversationNotActiveError,
} from "./conversation";
import { escalateConversation } from "./escalation";

// ---------- errors (mapped to HTTP in lib/api.ts) ----------

export class SupportDisabledError extends Error {
  code = "SUPPORT_DISABLED";
  constructor() {
    super("SUPPORT_DISABLED");
  }
}
export class SupportRateLimitedError extends Error {
  code = "SUPPORT_RATE_LIMITED";
  retryAfterSeconds: number;
  constructor(retryAfterSeconds: number) {
    super("SUPPORT_RATE_LIMITED");
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
export class SupportQuotaError extends Error {
  code: "SUPPORT_QUOTA_MESSAGES" | "SUPPORT_QUOTA_TOKENS";
  constructor(code: "SUPPORT_QUOTA_MESSAGES" | "SUPPORT_QUOTA_TOKENS") {
    super(code);
    this.code = code;
  }
}
export class SupportLockedError extends Error {
  code = "SUPPORT_LOCKED";
  constructor() {
    super("SUPPORT_LOCKED");
  }
}

// ---------- canned replies (the client maps these codes to localized text) ----------

export const CANNED = {
  injection: "__CANNED_INJECTION__",
  repeat: "__CANNED_REPEAT__",
  humanHandoff: "__CANNED_HUMAN__",
  abuseLocked: "__CANNED_LOCKED__",
} as const;

export type CannedCode = "SUPPORT_CANNED_INJECTION" | "SUPPORT_CANNED_REPEAT" | "SUPPORT_CANNED_LOCKED";

// ---------- read model ----------

export type SupportQuotaSnapshot = {
  messages: { used: number; quota: number | null };
  tokens: { used: number; quota: number };
};

export type SupportOverview = {
  enabled: boolean;
  usable: boolean;
  conversation: { id: string; status: string; escalatedTicketId: string | null } | null;
  quota: SupportQuotaSnapshot;
  planName: string;
  maxMsgChars: number;
  strikes: number;
};

export async function getSupportOverview(userId: string): Promise<SupportOverview> {
  const settings = await getSupportSettings();
  const [limits, usage, conversation] = await Promise.all([
    getEffectiveSupportLimits(userId),
    getSupportUsage(userId),
    getDisplayConversation(userId),
  ]);
  return {
    enabled: settings.enabled,
    usable: isSupportUsable(settings),
    conversation: conversation
      ? { id: conversation.id, status: conversation.status, escalatedTicketId: conversation.escalatedTicketId }
      : null,
    quota: {
      messages: { used: usage.messagesUsed, quota: limits.messagesQuota },
      tokens: { used: usage.tokensUsed, quota: limits.tokensQuota },
    },
    planName: limits.planName,
    maxMsgChars: settings.maxMsgChars,
    strikes: conversation?.injectionStrikes ?? 0,
  };
}

export async function getConversationMessages(userId: string, conversationId: string) {
  const conv = await getConversationForUser(userId, conversationId);
  if (!conv) return null;
  return getMessages(conv.id);
}

export async function startNewConversation(userId: string): Promise<SupportConversation> {
  const { startNewConversation: startNew } = await import("./conversation");
  return startNew(userId);
}

// ---------- main pipeline ----------

export type SupportRequestResult =
  | { kind: "reply"; conversationId: string; reply: string; quota: SupportQuotaSnapshot }
  | { kind: "escalated"; conversationId: string; reply: string; ticketId: string; quota: SupportQuotaSnapshot }
  | {
      kind: "refused";
      conversationId: string;
      reply: string;
      cannedCode: CannedCode;
      strikes: number;
      locked: boolean;
      quota: SupportQuotaSnapshot;
    };

export async function handleSupportMessage(args: {
  userId: string;
  userName: string;
  userEmail: string;
  message: string;
  conversationId: string | null;
  siteId: string | null;
}): Promise<SupportRequestResult> {
  const settings = await getSupportSettings();
  if (!settings.enabled || !isSupportUsable(settings)) throw new SupportDisabledError();

  const conversation = await ensureConversation(args.userId, args.conversationId, args.siteId);
  if (conversation.status !== "ACTIVE") throw new ConversationNotActiveError();

  const quotaSnapshot = async (): Promise<SupportQuotaSnapshot> => {
    const [limits, usage] = await Promise.all([getEffectiveSupportLimits(args.userId), getSupportUsage(args.userId)]);
    return {
      messages: { used: usage.messagesUsed, quota: limits.messagesQuota },
      tokens: { used: usage.tokensUsed, quota: limits.tokensQuota },
    };
  };

  // --- strike lock ---
  if (conversation.injectionStrikes >= SUPPORT_DEFAULTS.maxStrikes) {
    throw new SupportLockedError();
  }

  // --- hourly rate limit (rolling 1h window) ---
  const hourly = await getHourlyUsage(args.userId);
  if (hourly >= settings.hourlyLimit) {
    const oldest = await oldestRecentUserMessage(args.userId);
    const retryAfterSeconds = oldest
      ? Math.max(60, Math.ceil((oldest.getTime() + 60 * 60 * 1000 - Date.now()) / 1000))
      : 3600;
    throw new SupportRateLimitedError(Math.min(retryAfterSeconds, 3600));
  }

  // --- monthly quota (messages + tokens) — hard stop for a live chat ---
  const [limits, usage] = await Promise.all([getEffectiveSupportLimits(args.userId), getSupportUsage(args.userId)]);
  const quotaCheck = decideQuotaAllowed(usage, limits);
  if (!quotaCheck.allowed) {
    if (quotaCheck.code === "SUPPORT_DISABLED") throw new SupportDisabledError();
    throw new SupportQuotaError(quotaCheck.code);
  }

  // --- input clamp ---
  const message = args.message.trim().slice(0, settings.maxMsgChars);
  if (!message) throw new SupportDisabledError(); // empty input is a client bug

  const history = await getMessages(conversation.id);
  const normalized = normalizeText(message);

  // --- layer 1: injection screen (zero model tokens) ---
  if (detectInjection(message)) {
    return guardRefusal({
      conversation,
      user: { id: args.userId, name: args.userName, email: args.userEmail },
      message,
      history,
      canned: CANNED.injection,
      cannedCode: "SUPPORT_CANNED_INJECTION",
      quotaSnapshot,
    });
  }

  // --- repetition screen (zero model tokens) ---
  const previousUserNormalized = history
    .filter((m) => m.role === "user")
    .slice(-5)
    .map((m) => normalizeText(m.content));
  const repeats = countIdenticalRepeats(normalized, previousUserNormalized);
  if (repeats >= SUPPORT_DEFAULTS.maxIdenticalRepeats - 1) {
    return guardRefusal({
      conversation,
      user: { id: args.userId, name: args.userName, email: args.userEmail },
      message,
      history,
      canned: CANNED.repeat,
      cannedCode: "SUPPORT_CANNED_REPEAT",
      quotaSnapshot,
    });
  }

  await stampTitleIfEmpty(conversation.id, message);
  await appendMessage(conversation.id, "user", message);

  // The escalation transcript MUST include the triggering message itself —
  // `history` was snapshotted before the append above, and the admin ticket
  // (and the learning loop's question half) depends on seeing the last user
  // message, especially in single-message conversations.
  const historyWithCurrent = [
    ...history,
    { role: "user" as const, content: message, createdAt: new Date() },
  ];

  // --- deterministic human handoff (zero model tokens) ---
  if (detectHumanRequest(message)) {
    const ticketId = await escalateAndClose({
      conversation,
      user: { id: args.userId, name: args.userName, email: args.userEmail },
      kind: "HUMAN_REQUESTED",
      reason: "User explicitly requested a human (deterministic match)",
      category: "OTHER",
      messages: historyWithCurrent,
      model: settings.model,
    });
    return {
      kind: "escalated",
      conversationId: conversation.id,
      reply: CANNED.humanHandoff,
      ticketId,
      quota: await quotaSnapshot(),
    };
  }

  // --- model call (the ONLY token-spending step) ---
  const historyWindow = history.map((m) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  }));
  const [plans, currentLimits, learnedEntries] = await Promise.all([
    listPlans(),
    getEffectiveSupportLimits(args.userId),
    listApprovedForPrompt(),
  ]);
  const learned = renderLearnedSection(learnedEntries);
  const knowledge = buildKnowledgeSection({
    plans: plans.map((p) => ({
      name: p.name,
      priceUsdCents: p.priceUsd,
      monthlyTokenQuota: p.agentTokenQuota,
      sitesLimit: p.sitesLimit,
      supportMessagesPerMonth: p.supportQuota, // null = AI support chat disabled on this plan
      supportTokenQuota: p.supportTokenQuota,
      features: p.featuresJson,
    })),
    userState: {
      plan: currentLimits.planName,
      supportQuota: currentLimits.messagesQuota,
      supportMessagesUsedThisMonth: usage.messagesUsed,
      supportTokensUsedThisMonth: usage.tokensUsed,
      supportTokenQuota: currentLimits.tokensQuota,
    },
    extra: settings.knowledgeExtra,
    learned: learned.text,
  });
  const messages = buildSupportMessages({
    systemPrompt: settings.systemPrompt?.trim() || defaultSystemPrompt(),
    knowledgeSection: knowledge,
    history: historyWindow,
    userMessage: message,
    historyTurns: settings.historyTurns,
  });

  let rawReply: string;
  let inputTokens: number;
  let outputTokens: number;
  try {
    const result = await chat({
      userId: args.userId,
      purpose: "support",
      model: settings.model!,
      messages,
      maxTokens: settings.maxReplyTokens,
      jsonMode: true,
      noMock: true,
    });
    rawReply = result.text;
    inputTokens = result.inputTokens;
    outputTokens = result.outputTokens;
    // Learning-loop telemetry: stamp the entries that were packed into this
    // prompt (fire-and-forget — never blocks or fails the reply).
    recordLearnedUsage(learned.usedIds);
  } catch (firstError) {
    // Incident 2026-12-28: a relay that does not serve the configured support
    // model fails EVERY support message while the builder model keeps working
    // — and the admin "Test connection" probe only exercised aiModel, so the
    // admin panel looked perfectly healthy. One transparent retry on the
    // BUILDER model (same baseUrl/key) turns "support is down" into "support
    // answers with the builder model"; the AiCall ledger row records the
    // model that actually answered, so per-purpose cost stays honest.
    const fallbackModel = (await getSystemSettings())?.aiModel ?? null;
    if (!fallbackModel || fallbackModel === settings.model) {
      if (firstError instanceof AiApiError) throw firstError;
      throw new AiApiError("Support model call failed", 502);
    }
    log.warn("support", "support model call failed — retrying once on the builder model", {
      supportModel: settings.model,
      fallbackModel,
      error: firstError instanceof Error ? firstError.message : String(firstError),
    });
    try {
      const result = await chat({
        userId: args.userId,
        purpose: "support",
        model: fallbackModel,
        messages,
        maxTokens: settings.maxReplyTokens,
        jsonMode: true,
        noMock: true,
      });
      rawReply = result.text;
      inputTokens = result.inputTokens;
      outputTokens = result.outputTokens;
      recordLearnedUsage(learned.usedIds);
    } catch (e) {
      // The user's message IS persisted above (context not lost); the
      // transparent failure lets them retry or file a regular ticket. NEVER a
      // mock answer (noMock upstream), NEVER a silent swallow.
      if (e instanceof AiApiError) throw e;
      throw new AiApiError("Support model call failed", 502);
    }
  }

  // --- layer 3: output screen ---
  const parsed = parseAgentReply(rawReply);
  const screened = screenOutput(parsed.reply);
  const reply = screened.text || CANNED.humanHandoff; // an empty model answer never reaches the user
  await appendMessage(conversation.id, "assistant", reply, {
    flagged: screened.redacted || parsed.degraded,
    inputTokens,
    outputTokens,
  });

  // --- agent-flagged escalation (executed SERVER-side — the model has no agency) ---
  if (parsed.escalate) {
    const ticketId = await escalateAndClose({
      conversation,
      user: { id: args.userId, name: args.userName, email: args.userEmail },
      kind: "CANNOT_ANSWER",
      reason: parsed.reason,
      category: parsed.category,
      messages: historyWithCurrent,
      model: settings.model,
    });
    return {
      kind: "escalated",
      conversationId: conversation.id,
      reply,
      ticketId,
      quota: await quotaSnapshot(),
    };
  }

  return {
    kind: "reply",
    conversationId: conversation.id,
    reply,
    quota: await quotaSnapshot(),
  };
}

// ---------- helpers ----------

async function guardRefusal(a: {
  conversation: SupportConversation;
  user: { id: string; name: string; email: string };
  message: string;
  history: SupportMessage[];
  canned: string;
  cannedCode: CannedCode;
  quotaSnapshot: () => Promise<SupportQuotaSnapshot>;
}): Promise<SupportRequestResult> {
  await appendMessage(a.conversation.id, "user", a.message, { flagged: true });
  const strikes = await incrementStrikes(a.conversation.id);
  const locked = strikes >= SUPPORT_DEFAULTS.maxStrikes;

  if (locked) {
    // 3rd strike: lock the conversation + ABUSE ticket for the admin.
    await escalateAndClose({
      conversation: a.conversation,
      user: a.user,
      kind: "ABUSE",
      reason: "Repeated prompt-injection attempts — conversation locked",
      category: "ABUSE",
      // The attack message itself MUST reach the admin's transcript — it was
      // appended above but a.history predates that append.
      messages: [...a.history, { role: "user" as const, content: a.message, createdAt: new Date() }],
      model: null,
      strikes,
    });
    await appendMessage(a.conversation.id, "assistant", CANNED.abuseLocked, { flagged: true });
    return {
      kind: "refused",
      conversationId: a.conversation.id,
      reply: CANNED.abuseLocked,
      cannedCode: "SUPPORT_CANNED_LOCKED",
      strikes,
      locked: true,
      quota: await a.quotaSnapshot(),
    };
  }

  await appendMessage(a.conversation.id, "assistant", a.canned, { flagged: true });
  return {
    kind: "refused",
    conversationId: a.conversation.id,
    reply: a.canned,
    cannedCode: a.cannedCode,
    strikes,
    locked: false,
    quota: await a.quotaSnapshot(),
  };
}

async function escalateAndClose(a: {
  conversation: Pick<SupportConversation, "id" | "userId" | "siteId" | "title" | "status">;
  user: { id: string; name: string; email: string };
  kind: "CANNOT_ANSWER" | "HUMAN_REQUESTED" | "ABUSE";
  reason: string | null;
  category: SupportCategory;
  messages: Pick<SupportMessage, "role" | "content" | "createdAt">[];
  model: string | null;
  strikes?: number;
}): Promise<string> {
  return escalateConversation({
    conversation: a.conversation,
    user: a.user,
    kind: a.kind,
    reason: a.reason,
    category: a.category,
    messages: a.messages,
    model: a.model,
    strikes: a.strikes,
  });
}

/** Oldest user message inside the current 1h window — powers retry-after. */
async function oldestRecentUserMessage(userId: string): Promise<Date | null> {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const row = await db.supportMessage.findFirst({
    where: { role: "user", createdAt: { gte: oneHourAgo }, conversation: { userId } },
    orderBy: { createdAt: "asc" },
    select: { createdAt: true },
  });
  return row?.createdAt ?? null;
}
