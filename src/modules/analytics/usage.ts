// Analytics module — AI token usage queries (dashboard + admin).

import { db } from "@/lib/db";
import { getEffectiveLimits } from "@/modules/billing/billing-service";

export type UsageSummary = {
  totalTokens: number;
  quota: number;
  planName: string;
  byPurpose: { purpose: string; tokens: number }[];
  // Mock transparency (Phase 0): tokens that came from the deterministic mock
  // generators instead of a real AI API. Users must be able to see when their
  // quota was spent on demo content.
  mockTokens: number;
  realTokens: number;
  mockCalls: number;
  realCalls: number;
};

export function monthStart(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export async function getUserMonthUsage(userId: string): Promise<UsageSummary> {
  const month = { userId, createdAt: { gte: monthStart() } };

  const rows = await db.aiCall.groupBy({
    by: ["purpose"],
    where: month,
    _sum: { inputTokens: true, outputTokens: true },
  });

  const byPurpose = rows
    .map((r) => ({
      purpose: r.purpose,
      tokens: (r._sum.inputTokens ?? 0) + (r._sum.outputTokens ?? 0),
    }))
    .sort((a, b) => b.tokens - a.tokens);

  const totalTokens = byPurpose.reduce((acc, r) => acc + r.tokens, 0);

  const mockRows = await db.aiCall.groupBy({
    by: ["provider"],
    where: month,
    _count: { _all: true },
    _sum: { inputTokens: true, outputTokens: true },
  });
  let mockTokens = 0;
  let realTokens = 0;
  let mockCalls = 0;
  let realCalls = 0;
  for (const r of mockRows) {
    const tokens = (r._sum.inputTokens ?? 0) + (r._sum.outputTokens ?? 0);
    const calls = r._count._all;
    if (r.provider === "mock") {
      mockTokens += tokens;
      mockCalls += calls;
    } else {
      realTokens += tokens;
      realCalls += calls;
    }
  }

  // Effective quota honors the admin per-user override when set, else the
  // active plan (management essentials — same source as the quota gate).
  const limits = await getEffectiveLimits(userId);
  return {
    totalTokens,
    quota: limits.tokenQuota,
    planName: limits.planName,
    byPurpose,
    mockTokens,
    realTokens,
    mockCalls,
    realCalls,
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
