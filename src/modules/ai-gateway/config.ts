// AI gateway module — settings reader + shared type re-exports.
// The actual call path lives in ./index.ts; mock generators in ./mock/.

import { db } from "@/lib/db";

export type { SiteSpec, SiteSpecSection, SiteSpecPage, SiteSpecContentType, ChangePlanOp, ChangePlanDiff, ChangePlanOpType } from "./spec";

/** Build pipeline phase entry (stored as JSON in BuildJob.phasesJson). */
export type BuildPhase = {
  key: string;
  label: string;
  status: "PENDING" | "RUNNING" | "DONE" | "FAILED";
};

export type SystemSettings = {
  aiBaseUrl: string | null;
  aiApiKey: string | null;
  aiModel: string | null;
  aiMaxTokensPerJob: number;
  /** Per-call timeout (Phase 3): transport failure → mock fallback / retry. */
  aiTimeoutMs: number;
  umamiUrl: string | null;
  umamiSiteId: string | null;
  mockPayment: boolean;
  /** Kill-switch: refuse mock generation with a transparent error (Phase 0). */
  aiMockDisabled: boolean;
  /** Soft-overdraft grace (quota policy): real AI calls keep working until
   *  monthly usage passes quota + this many tokens; every over-quota call is
   *  metered (AiCall.overdraft) so the admin can size per-user quotas. */
  quotaOverdraftTokens: number;
  /** Image pipeline (Phase 2): "local" | "openai" + budget + real model name. */
  imageProvider: string;
  imageModel: string | null;
  maxImagesPerBuild: number;
  /** Payments (Phase 4): "mock" | "zarinpal" — see billing/payment-gateway.ts. */
  paymentProvider: string;
  zarinpalMerchantId: string | null;
  zarinpalSandbox: boolean;
  /** Rials per 1 USD — required for zarinpal; we never invent an exchange rate. */
  rialPerUsd: number | null;
  /** Phase 5 — SMTP delivery of form-submission notifications (mailer module). */
  smtpHost: string | null;
  smtpPort: number | null;
  smtpUser: string | null;
  smtpPass: string | null;
  smtpFrom: string | null;
  smtpSecure: boolean;
  /** Support agent (modules/support): separate chat model + anti-abuse budgets. */
  supportEnabled: boolean;
  supportModel: string | null;
  supportSystemPrompt: string | null;
  supportKnowledgeExtra: string | null;
  supportHourlyLimit: number;
  supportMonthlyTokens: number;
  supportMaxReplyTokens: number;
  supportHistoryTurns: number;
  supportMaxMsgChars: number;
  /** URL-based locales (0.19.0): default language of the deployment —
   *  drives "/" → "/{defaultLocale}" and legacy 308 redirects. */
  defaultLocale: string;
};

export async function getSystemSettings() {
  return db.setting.findUnique({ where: { id: "system" } });
}

export async function updateSystemSettings(data: Partial<SystemSettings>) {
  return db.setting.upsert({
    where: { id: "system" },
    update: data,
    create: { id: "system", ...data },
  });
}

/** True when a real OpenAI-compatible API is fully configured. */
export function isRealAiConfigured(s: {
  aiBaseUrl: string | null;
  aiApiKey: string | null;
  aiModel: string | null;
} | null): boolean {
  return Boolean(s?.aiBaseUrl && s?.aiApiKey && s?.aiModel);
}
