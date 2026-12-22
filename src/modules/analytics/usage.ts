// Analytics module — AI token usage queries (dashboard + admin).

import { db } from "@/lib/db";
import { getCurrentSubscription } from "@/modules/billing/billing-service";

export type UsageSummary = {
  totalTokens: number;
  quota: number;
  planName: string;
  byPurpose: { purpose: string; tokens: number }[];
};

export function monthStart(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export async function getUserMonthUsage(userId: string): Promise<UsageSummary> {
  const rows = await db.aiCall.groupBy({
    by: ["purpose"],
    where: { userId, createdAt: { gte: monthStart() } },
    _sum: { inputTokens: true, outputTokens: true },
  });

  const byPurpose = rows
    .map((r) => ({
      purpose: r.purpose,
      tokens: (r._sum.inputTokens ?? 0) + (r._sum.outputTokens ?? 0),
    }))
    .sort((a, b) => b.tokens - a.tokens);

  const totalTokens = byPurpose.reduce((acc, r) => acc + r.tokens, 0);

  const sub = await getCurrentSubscription(userId);
  return {
    totalTokens,
    quota: sub?.plan.agentTokenQuota ?? 50_000,
    planName: sub?.plan.name ?? "Free",
    byPurpose,
  };
}

// ---------- Admin ----------

export type DailyUsagePoint = { day: string; tokens: number };

export async function getAdminDailyUsage(days = 14): Promise<DailyUsagePoint[]> {
  const since = new Date();
  since.setDate(since.getDate() - (days - 1));
  since.setHours(0, 0, 0, 0);

  const calls = await db.aiCall.findMany({
    where: { createdAt: { gte: since } },
    select: { createdAt: true, inputTokens: true, outputTokens: true },
  });

  const buckets = new Map<string, number>();
  for (let i = 0; i < days; i++) {
    const d = new Date(since);
    d.setDate(d.getDate() + i);
    buckets.set(d.toISOString().slice(0, 10), 0);
  }
  for (const c of calls) {
    const key = c.createdAt.toISOString().slice(0, 10);
    if (buckets.has(key)) {
      buckets.set(key, (buckets.get(key) ?? 0) + c.inputTokens + c.outputTokens);
    }
  }

  return Array.from(buckets.entries()).map(([day, tokens]) => ({
    day: day.slice(5), // "MM-DD"
    tokens,
  }));
}

export async function getAdminMonthTokens() {
  const agg = await db.aiCall.aggregate({
    where: { createdAt: { gte: monthStart() } },
    _sum: { inputTokens: true, outputTokens: true },
  });
  return (agg._sum.inputTokens ?? 0) + (agg._sum.outputTokens ?? 0);
}
