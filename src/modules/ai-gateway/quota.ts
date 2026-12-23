// Quota enforcement for the AI gateway.
// Quota = the user's active plan agentTokenQuota; usage = sum of AiCall
// input+output tokens for the current calendar month.

import { db } from "@/lib/db";
import { getEffectiveLimits } from "@/modules/billing/billing-service";
import { monthStart } from "@/modules/analytics/usage";

export const DEFAULT_QUOTA = 50_000; // Free-plan fallback

export class QuotaExceededError extends Error {
  code = "QUOTA_EXCEEDED";
  used: number;
  quota: number;
  constructor(used: number, quota: number) {
    super(`Monthly AI quota exceeded: ${used}/${quota} tokens used. Upgrade your plan for more.`);
    this.name = "QuotaExceededError";
    this.used = used;
    this.quota = quota;
  }
}

export async function getUserQuota(userId: string): Promise<{ used: number; quota: number; remaining: number }> {
  // Mock rows (provider = "mock") are ledger bookkeeping only — the mock
  // generator costs the platform nothing and demo content must never eat the
  // user's real monthly quota (roadmap Phase 0, problem 5 / acceptance 4).
  const agg = await db.aiCall.aggregate({
    where: { userId, provider: { not: "mock" }, createdAt: { gte: monthStart() } },
    _sum: { inputTokens: true, outputTokens: true },
  });
  const used = (agg._sum.inputTokens ?? 0) + (agg._sum.outputTokens ?? 0);
  // Effective quota = admin per-user override when set, else the active plan
  // (management essentials — one source of truth: billing.getEffectiveLimits).
  const { tokenQuota: quota } = await getEffectiveLimits(userId);
  return { used, quota, remaining: Math.max(0, quota - used) };
}

export async function assertQuota(userId: string): Promise<{ used: number; quota: number }> {
  const { used, quota } = await getUserQuota(userId);
  if (used >= quota) throw new QuotaExceededError(used, quota);
  return { used, quota };
}
