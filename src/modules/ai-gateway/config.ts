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
  // Image generation (optional): explicit endpoint + model override.
  aiImageUrl: string | null;
  aiImageModel: string | null;
  aiMaxTokensPerJob: number;
  // Stock image providers.
  pixabayApiKey: string | null;
  openverseClientId: string | null;
  openverseClientSecret: string | null;
  umamiUrl: string | null;
  umamiSiteId: string | null;
  mockPayment: boolean;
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
