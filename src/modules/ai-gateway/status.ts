// AI status — answers "is site generation real or mock right now?" at a glance.
// Read-only; safe to call from server components. Used by /admin/health and
// /admin/settings so the silent mock fallback becomes visible.

import { db } from "@/lib/db";
import { getSystemSettings, isRealAiConfigured } from "./config";

export type AiStatusMode = "REAL" | "PARTIAL" | "MOCK";

export type AiCallBreakdown = {
  /** "mock" or the configured model name (e.g. "glm-4.6"). */
  provider: string;
  calls: number;
  tokens: number;
};

export type AiStatus = {
  /** REAL = fully configured; PARTIAL = some fields set, not all; MOCK = none. */
  mode: AiStatusMode;
  model: string | null;
  baseUrl: string | null;
  /** Provider breakdown of AI calls in the last 24h. */
  last24h: AiCallBreakdown[];
  lastCallAt: Date | null;
  /** Provider of the most recent call ("mock" or model name). */
  lastCallProvider: string | null;
  /**
   * True when a real API IS configured but the last 24h contain mock calls —
   * that combination means the silent transport-failure fallback fired
   * (dead/unreachable API, HTTP errors). Exactly what an admin must see.
   */
  fallbackSuspected: boolean;
};

const DAY_MS = 24 * 60 * 60 * 1000;

export async function getAiStatus(): Promise<AiStatus> {
  const settings = await getSystemSettings();

  const configured = isRealAiConfigured(settings);
  const touched = Boolean(settings?.aiBaseUrl || settings?.aiApiKey || settings?.aiModel);
  const mode: AiStatusMode = configured ? "REAL" : touched ? "PARTIAL" : "MOCK";

  const since = new Date(Date.now() - DAY_MS);
  const [rows, lastCall] = await Promise.all([
    db.aiCall.groupBy({
      by: ["provider"],
      where: { createdAt: { gte: since } },
      _count: { provider: true },
      _sum: { inputTokens: true, outputTokens: true },
    }),
    db.aiCall.findFirst({ orderBy: { createdAt: "desc" }, select: { createdAt: true, provider: true } }),
  ]);

  const last24h: AiCallBreakdown[] = rows
    .map((r) => ({
      provider: r.provider,
      calls: r._count.provider,
      tokens: (r._sum.inputTokens ?? 0) + (r._sum.outputTokens ?? 0),
    }))
    .sort((a, b) => b.calls - a.calls);

  return {
    mode,
    model: settings?.aiModel ?? null,
    baseUrl: settings?.aiBaseUrl ?? null,
    last24h,
    lastCallAt: lastCall?.createdAt ?? null,
    lastCallProvider: lastCall?.provider ?? null,
    fallbackSuspected: configured && last24h.some((r) => r.provider === "mock"),
  };
}
