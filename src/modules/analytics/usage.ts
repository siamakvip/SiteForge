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
  // Soft-overdraft metering: real tokens spent while already past the quota
  // (the gateway keeps working inside the admin grace). This is the number
  // that tells the admin how far past the plan quota a user ACTUALLY runs.
  overdraftTokens: number;
  overdraftCalls: number;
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

  // Soft-overdraft metering (real calls only).
  const overdraftAgg = await db.aiCall.aggregate({
    where: { ...month, overdraft: true, provider: { not: "mock" } },
    _sum: { inputTokens: true, outputTokens: true },
    _count: { _all: true },
  });
  const overdraftTokens =
    (overdraftAgg._sum.inputTokens ?? 0) + (overdraftAgg._sum.outputTokens ?? 0);
  const overdraftCalls = overdraftAgg._count._all;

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
    overdraftTokens,
    overdraftCalls,
  };
}

/** Per-user overdraft breakdown for the CURRENT month (admin quota sizing). */
export async function getAdminOverdraftByUser(): Promise<
  { userId: string; overdraftTokens: number; overdraftCalls: number }[]
> {
  const rows = await db.aiCall.groupBy({
    by: ["userId"],
    where: { createdAt: { gte: monthStart() }, overdraft: true, provider: { not: "mock" }, userId: { not: null } },
    _sum: { inputTokens: true, outputTokens: true },
    _count: { _all: true },
  });
  return rows
    .map((r) => ({
      userId: r.userId as string,
      overdraftTokens: (r._sum.inputTokens ?? 0) + (r._sum.outputTokens ?? 0),
      overdraftCalls: r._count._all,
    }))
    .sort((a, b) => b.overdraftTokens - a.overdraftTokens);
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
