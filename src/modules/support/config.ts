// Support-agent configuration and per-user effective limits.
//
// Quota model (per user, per calendar month) — BOTH units, as decided:
// - messages: counted from SupportMessage rows (role=user) via the
//   conversation relation — the natural, user-comprehensible unit.
// - tokens: summed from the AiCall ledger (purpose="support") — the honest
//   cost unit. Support tokens NEVER touch the builder quota (see
//   ai-gateway/quota.ts which excludes purpose="support").
//
// Precedence (mirrors billing.getEffectiveLimits): admin per-user override >
// plan > platform defaults. Plan.supportQuota === null means AI support is
// DISABLED for that plan — the admin decides per plan (Free can be off while
// Starter/Pro are on). An override on a disabled plan re-enables it for that
// single user (e.g. a trial grant).

import { db } from "@/lib/db";
import { monthStart } from "@/modules/analytics/usage";
import { getCurrentSubscription } from "@/modules/billing/billing-service";

export const SUPPORT_DEFAULTS = {
  /** Per-user messages/month when neither plan nor override defines one. */
  monthlyMessages: 10,
  /** Per-user tokens/month when neither plan nor override defines one. */
  monthlyTokens: 100_000,
  /** Rolling-window cap: user messages per hour (abuse damper). */
  hourlyLimit: 10,
  /** Hard cap per model answer (tokens). */
  maxReplyTokens: 900,
  /** Conversation window sent to the model (TURNS — a turn = user+assistant). */
  historyTurns: 12,
  /** Input clamp per user message (chars). */
  maxMsgChars: 2000,
  /** Prompt-injection / repetition strikes before the conversation locks. */
  maxStrikes: 3,
  /** Identical repeats of one user message before refusal. */
  maxIdenticalRepeats: 3,
};

export type SupportSettings = {
  enabled: boolean;
  model: string | null;
  systemPrompt: string | null;
  knowledgeExtra: string | null;
  hourlyLimit: number;
  monthlyTokens: number;
  maxReplyTokens: number;
  historyTurns: number;
  maxMsgChars: number;
  aiBaseUrl: string | null;
  aiApiKey: string | null;
};

function clampInt(v: unknown, fallback: number, min: number, max: number): number {
  const n = typeof v === "number" && Number.isFinite(v) ? Math.floor(v) : fallback;
  return Math.min(max, Math.max(min, n));
}

export async function getSupportSettings(): Promise<SupportSettings> {
  const s = await db.setting.findUnique({ where: { id: "system" } });
  return {
    enabled: s?.supportEnabled ?? false,
    model: s?.supportModel ?? null,
    systemPrompt: s?.supportSystemPrompt ?? null,
    knowledgeExtra: s?.supportKnowledgeExtra ?? null,
    hourlyLimit: clampInt(s?.supportHourlyLimit, SUPPORT_DEFAULTS.hourlyLimit, 1, 1000),
    monthlyTokens: clampInt(s?.supportMonthlyTokens, SUPPORT_DEFAULTS.monthlyTokens, 1000, 50_000_000),
    maxReplyTokens: clampInt(s?.supportMaxReplyTokens, SUPPORT_DEFAULTS.maxReplyTokens, 100, 8000),
    historyTurns: clampInt(s?.supportHistoryTurns, SUPPORT_DEFAULTS.historyTurns, 1, 50),
    maxMsgChars: clampInt(s?.supportMaxMsgChars, SUPPORT_DEFAULTS.maxMsgChars, 100, 8000),
    aiBaseUrl: s?.aiBaseUrl ?? null,
    aiApiKey: s?.aiApiKey ?? null,
  };
}

/**
 * The support agent is usable only when the admin enabled it AND a separate
 * model is set AND the shared OpenAI-compatible endpoint is fully configured.
 * There is deliberately NO mock fallback for support.
 */
export function isSupportUsable(s: SupportSettings): boolean {
  return Boolean(s.enabled && s.model && s.aiBaseUrl && s.aiApiKey);
}

// ---------- effective per-user limits ----------

export type EffectiveSupportLimits = {
  /** Max user messages/month; null = AI support disabled for this user. */
  messagesQuota: number | null;
  /** Max support tokens/month (input+output, from the AiCall ledger). */
  tokensQuota: number;
  planName: string;
  messagesSource: "plan" | "override" | "default";
  tokensSource: "plan" | "override" | "default";
};

export type PlanSupportShape = {
  supportQuota: number | null;
  supportTokenQuota: number | null;
} | null;

export type UserOverrideShape = {
  supportQuotaOverride: number | null;
  supportTokenQuotaOverride: number | null;
} | null;

/**
 * PURE core (unit-tested): precedence override > plan > default, with the
 * plan-null-means-disabled rule. An override wins even over a disabled plan.
 */
export function decideSupportLimits(
  plan: PlanSupportShape,
  overrides: UserOverrideShape,
  defaults: { monthlyMessages: number; monthlyTokens: number } = SUPPORT_DEFAULTS
): EffectiveSupportLimits {
  // --- messages ---
  let messagesQuota: number | null;
  let messagesSource: EffectiveSupportLimits["messagesSource"];
  if (overrides?.supportQuotaOverride != null) {
    messagesQuota = overrides.supportQuotaOverride;
    messagesSource = "override";
  } else if (plan) {
    messagesQuota = plan.supportQuota; // null → disabled for this plan
    messagesSource = plan.supportQuota != null ? "plan" : "default";
  } else {
    messagesQuota = defaults.monthlyMessages;
    messagesSource = "default";
  }

  // --- tokens ---
  let tokensQuota: number;
  let tokensSource: EffectiveSupportLimits["tokensSource"];
  if (overrides?.supportTokenQuotaOverride != null) {
    tokensQuota = overrides.supportTokenQuotaOverride;
    tokensSource = "override";
  } else if (plan?.supportTokenQuota != null) {
    tokensQuota = plan.supportTokenQuota;
    tokensSource = "plan";
  } else {
    tokensQuota = defaults.monthlyTokens;
    tokensSource = "default";
  }

  return {
    messagesQuota,
    tokensQuota: Math.max(0, tokensQuota),
    planName: "—", // filled by the DB-bound wrapper below
    messagesSource,
    tokensSource,
  };
}

/** DB-bound wrapper — the single authoritative read for every enforcement point. */
export async function getEffectiveSupportLimits(userId: string): Promise<EffectiveSupportLimits> {
  const [user, sub] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: { supportQuotaOverride: true, supportTokenQuotaOverride: true },
    }),
    getCurrentSubscription(userId),
  ]);
  // Plan-less users fall back to the Free plan row (they may exist before any
  // checkout); if even that is missing, the platform defaults apply.
  const plan = sub?.plan ?? (await db.plan.findUnique({ where: { slug: "free" } }));
  const limits = decideSupportLimits(
    plan ? { supportQuota: plan.supportQuota, supportTokenQuota: plan.supportTokenQuota } : null,
    user
      ? { supportQuotaOverride: user.supportQuotaOverride, supportTokenQuotaOverride: user.supportTokenQuotaOverride }
      : null
  );
  return { ...limits, planName: plan?.name ?? "Free" };
}

// ---------- usage counters ----------

export type SupportUsage = { messagesUsed: number; tokensUsed: number };

/** Calendar-month usage (matches the builder quota's monthStart window). */
export async function getSupportUsage(userId: string): Promise<SupportUsage> {
  const monthStartAt = monthStart();
  const [messages, tokens] = await Promise.all([
    db.supportMessage.count({
      where: { role: "user", createdAt: { gte: monthStartAt }, conversation: { userId } },
    }),
    db.aiCall.aggregate({
      where: { userId, purpose: "support", provider: { not: "mock" }, createdAt: { gte: monthStartAt } },
      _sum: { inputTokens: true, outputTokens: true },
    }),
  ]);
  return {
    messagesUsed: messages,
    tokensUsed: (tokens._sum.inputTokens ?? 0) + (tokens._sum.outputTokens ?? 0),
  };
}

/** Rolling 1-hour window — the abuse damper (OWASP LLM10). */
export async function getHourlyUsage(userId: string): Promise<number> {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  return db.supportMessage.count({
    where: { role: "user", createdAt: { gte: oneHourAgo }, conversation: { userId } },
  });
}

// ---------- quota decision (pure, unit-tested) ----------

export type QuotaCheck =
  | { allowed: true; messagesRemaining: number; tokensRemaining: number }
  | { allowed: false; code: "SUPPORT_QUOTA_MESSAGES" | "SUPPORT_QUOTA_TOKENS" | "SUPPORT_DISABLED" };

/**
 * Hard-stop gate (support is interactive — unlike background builds there is
 * no soft overdraft: the user gets a transparent "quota reached" message with
 * an upgrade path instead of a silently degraded answer).
 */
export function decideQuotaAllowed(
  usage: SupportUsage,
  limits: EffectiveSupportLimits
): QuotaCheck {
  if (limits.messagesQuota == null) return { allowed: false, code: "SUPPORT_DISABLED" };
  if (usage.messagesUsed >= limits.messagesQuota) {
    return { allowed: false, code: "SUPPORT_QUOTA_MESSAGES" };
  }
  if (usage.tokensUsed >= limits.tokensQuota) {
    return { allowed: false, code: "SUPPORT_QUOTA_TOKENS" };
  }
  return {
    allowed: true,
    messagesRemaining: limits.messagesQuota - usage.messagesUsed,
    tokensRemaining: limits.tokensQuota - usage.tokensUsed,
  };
}
