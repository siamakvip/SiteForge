// Quota policy for the AI gateway.
// Quota = the user's active plan agentTokenQuota (or admin override); usage =
// sum of AiCall input+output tokens for the current calendar month (mock
// rows excluded — demo content never eats quota).
//
// SOFT-OVERDRAFT POLICY (production incident 2026-12-26): killing a build
// mid-flight because the quota ran out produced repeatedly FAILED jobs and
// gave the admin no data to size quotas with. Instead:
// - The FIRST call that crosses the quota is always allowed (natural).
// - Calls that start while ALREADY over quota still succeed until usage
//   exceeds quota + quotaOverdraftTokens (admin setting, default 500k) —
//   the overage grace. Only beyond the grace does QuotaExceededError fire.
// - EVERY over-quota real call is metered in the ledger with overdraft=true,
//   so per-user overage is precisely measurable (admin decides the right
//   quota from data, not guesses).

import { db } from "@/lib/db";
import { getEffectiveLimits } from "@/modules/billing/billing-service";
import { monthStart } from "@/modules/analytics/usage";

export const DEFAULT_QUOTA = 50_000; // Free-plan fallback
export const DEFAULT_OVERDRAFT_TOKENS = 500_000; // Setting fallback when the row predates the column

export class QuotaExceededError extends Error {
  code = "QUOTA_EXCEEDED";
  used: number;
  quota: number;
  allowance: number;
  constructor(used: number, quota: number, allowance = 0) {
    super(
      allowance > 0
        ? `Monthly AI quota exhausted: ${used} tokens used against a ${quota} quota (+${allowance} overage grace). The monthly reset or a plan upgrade restores AI generation.`
        : `Monthly AI quota exhausted: ${used} tokens used against a ${quota} quota. The monthly reset or a plan upgrade restores AI generation.`
    );
    this.name = "QuotaExceededError";
    this.used = used;
    this.quota = quota;
    this.allowance = allowance;
  }
}

export async function getUserQuota(userId: string): Promise<{ used: number; quota: number; remaining: number }> {
  // Mock rows (provider = "mock") are ledger bookkeeping only — the mock
  // generator costs the platform nothing and demo content must never eat the
  // user's real monthly quota (roadmap Phase 0, problem 5 / acceptance 4).
  // Support-agent rows (purpose = "support") have their OWN budgets
  // (modules/support/quota.ts: per-plan messages + tokens) — counting them
  // here would silently drain the BUILDER quota every time a user chats with
  // support, so they are excluded from this sum.
  const agg = await db.aiCall.aggregate({
    where: { userId, provider: { not: "mock" }, purpose: { not: "support" }, createdAt: { gte: monthStart() } },
    _sum: { inputTokens: true, outputTokens: true },
  });
  const used = (agg._sum.inputTokens ?? 0) + (agg._sum.outputTokens ?? 0);
  // Effective quota = admin per-user override when set, else the active plan
  // (management essentials — one source of truth: billing.getEffectiveLimits).
  const { tokenQuota: quota } = await getEffectiveLimits(userId);
  return { used, quota, remaining: Math.max(0, quota - used) };
}

export type QuotaDecision = {
  used: number;
  quota: number;
  /** Admin-configured overage grace (Setting.quotaOverdraftTokens). */
  allowance: number;
  /** True when usage is already past the quota (overdraft zone). */
  overdraft: boolean;
  /** True when usage is past quota + allowance — AI calls must be refused. */
  blocked: boolean;
};

/** Pure decision core (unit-testable, no DB). */
export function quotaDecision(used: number, quota: number, allowance: number): QuotaDecision {
  const safeAllowance = Math.max(0, Math.floor(allowance));
  const over = used - quota;
  return {
    used,
    quota,
    allowance: safeAllowance,
    overdraft: over > 0,
    blocked: over >= safeAllowance,
  };
}

/** Admin-configured grace; the Setting row may predate the column. */
export async function getOverdraftAllowance(): Promise<number> {
  const s = await db.setting.findUnique({ where: { id: "system" } });
  return Math.max(0, s?.quotaOverdraftTokens ?? DEFAULT_OVERDRAFT_TOKENS);
}

/**
 * Gate for ONE AI call (gateway chat). Returns whether the call starts in the
 * overdraft zone (ledger rows are flagged with it). Throws only when the
 * overage grace is exhausted — see the soft-overdraft policy above.
 */
export async function assertQuotaForCall(userId: string): Promise<{ overdraft: boolean }> {
  const { used, quota } = await getUserQuota(userId);
  const decision = quotaDecision(used, quota, await getOverdraftAllowance());
  if (decision.blocked) throw new QuotaExceededError(used, quota, decision.allowance);
  return { overdraft: decision.overdraft };
}

/**
 * Gate for STARTING a job (plan/build). Same policy as single calls: a
 * depleted quota no longer refuses job starts while grace remains — the job
 * runs to completion and its exact overage is metered per call.
 */
export async function assertJobStartAllowed(userId: string): Promise<{ overdraft: boolean }> {
  return assertQuotaForCall(userId);
}
