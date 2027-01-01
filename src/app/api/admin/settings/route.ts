import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { getSystemSettings, updateSystemSettings } from "@/modules/ai-gateway/config";
import { bad, ok, errorResponse } from "@/lib/api";
import { redactSettingsForClient, resolveSecretUpdate } from "@/lib/secret-mask";
import { sanitizeDefaultLocale } from "@/i18n/default-locale";

// GET returns MASKED secrets (aiApiKey/smtpPass never leave the server in
// cleartext); PUT below resolves the masked echo back to the stored value.

export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  try {
    const settings = await getSystemSettings();
    return ok({ settings: settings ? redactSettingsForClient(settings) : null });
  } catch (e) {
    // e.g. missing tables or DB permission problems — surface the cause
    console.error("[admin/settings] GET failed:", e);
    return errorResponse(e);
  }
}

export async function PUT(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as {
    aiBaseUrl?: string | null;
    aiApiKey?: string | null;
    aiModel?: string | null;
    aiMaxTokensPerJob?: number;
    aiTimeoutMs?: number;
    umamiUrl?: string | null;
    umamiSiteId?: string | null;
    mockPayment?: boolean;
    aiMockDisabled?: boolean;
    quotaOverdraftTokens?: number;
    imageProvider?: string | null;
    imageModel?: string | null;
    maxImagesPerBuild?: number;
    paymentProvider?: string;
    zarinpalMerchantId?: string | null;
    zarinpalSandbox?: boolean;
    rialPerUsd?: number | null;
    smtpHost?: string | null;
    smtpPort?: number | null;
    smtpUser?: string | null;
    smtpPass?: string | null;
    smtpFrom?: string | null;
    smtpSecure?: boolean;
    supportEnabled?: boolean;
    supportModel?: string | null;
    supportSystemPrompt?: string | null;
    supportKnowledgeExtra?: string | null;
    supportHourlyLimit?: number;
    supportMonthlyTokens?: number;
    supportMaxReplyTokens?: number;
    supportHistoryTurns?: number;
    supportMaxMsgChars?: number;
    defaultLocale?: string;
  } | null;

  if (!body) return bad("Invalid payload.");

  // NOTE: wrapped so that infrastructure failures (DB permission errors,
  // missing table, disk full…) reach the admin UI as a readable toast message.
  try {
    return ok({ settings: await updateSettings(body) });
  } catch (e) {
    console.error("[admin/settings] PUT failed:", e);
    return errorResponse(e);
  }
}

async function updateSettings(body: {
  aiBaseUrl?: string | null;
  aiApiKey?: string | null;
  aiModel?: string | null;
  aiMaxTokensPerJob?: number;
  aiTimeoutMs?: number;
  umamiUrl?: string | null;
  umamiSiteId?: string | null;
  mockPayment?: boolean;
  aiMockDisabled?: boolean;
  quotaOverdraftTokens?: number;
  imageProvider?: string | null;
  imageModel?: string | null;
  maxImagesPerBuild?: number;
  paymentProvider?: string;
  zarinpalMerchantId?: string | null;
  zarinpalSandbox?: boolean;
  rialPerUsd?: number | null;
  smtpHost?: string | null;
  smtpPort?: number | null;
  smtpUser?: string | null;
  smtpPass?: string | null;
  smtpFrom?: string | null;
  smtpSecure?: boolean;
  supportEnabled?: boolean;
  supportModel?: string | null;
  supportSystemPrompt?: string | null;
  supportKnowledgeExtra?: string | null;
  supportHourlyLimit?: number;
  supportMonthlyTokens?: number;
  supportMaxReplyTokens?: number;
  supportHistoryTurns?: number;
  supportMaxMsgChars?: number;
  defaultLocale?: string;
}) {
  const maxTokens =
    typeof body.aiMaxTokensPerJob === "number" && body.aiMaxTokensPerJob > 0
      ? Math.floor(body.aiMaxTokensPerJob)
      : 200000;

  // Phase 3: per-call AI timeout policy (2s floor — lower values would abort
  // even healthy local calls; 10 min ceiling — a hung endpoint must never
  // wedge a worker slot forever).
  const aiTimeoutMs =
    typeof body.aiTimeoutMs === "number" && body.aiTimeoutMs > 0
      ? Math.min(600_000, Math.max(2_000, Math.floor(body.aiTimeoutMs)))
      : 120_000;

  // Soft-overdraft grace (quota policy): 0 disables the grace (hard quota);
  // 10M ceiling — the point is a measured grace, not an unlimited one.
  const quotaOverdraftTokens =
    typeof body.quotaOverdraftTokens === "number" && body.quotaOverdraftTokens >= 0
      ? Math.min(10_000_000, Math.floor(body.quotaOverdraftTokens))
      : 500_000;

  // Image pipeline (Phase 2) — provider whitelist + sane budget bounds.
  const imageProvider = body.imageProvider === "openai" ? "openai" : "local";
  const maxImages =
    typeof body.maxImagesPerBuild === "number" && body.maxImagesPerBuild > 0
      ? Math.min(200, Math.floor(body.maxImagesPerBuild))
      : 24;

  // Payments (Phase 4) — provider whitelist; zarinpal needs merchant + rate,
  // but storing an incomplete config is fine: checkout then fails with
  // PAYMENT_NOT_CONFIGURED (the gateway never guesses a rate).
  const paymentProvider = body.paymentProvider === "zarinpal" ? "zarinpal" : "mock";
  const merchant = (body.zarinpalMerchantId ?? "").trim() || null;
  const rialPerUsd =
    typeof body.rialPerUsd === "number" && Number.isFinite(body.rialPerUsd) && body.rialPerUsd > 0
      ? Math.floor(body.rialPerUsd)
      : null;

  // Secrets: resolve the (possibly masked) client values against storage.
  // - masked echo  → keep stored secret (the admin edited other fields)
  // - plain value  → replace
  // - empty        → aiApiKey cleared; smtpPass kept (blank=keep predates masking)
  const current = await getSystemSettings();
  const aiApiKey = resolveSecretUpdate(body.aiApiKey, current?.aiApiKey ?? null, null);
  const smtpPass = resolveSecretUpdate(body.smtpPass, current?.smtpPass ?? null, current?.smtpPass ?? null);

  // Phase 5 — SMTP for form-submission notifications. Incomplete config is
  // stored as-is: the mailer treats host+from as the minimum and no-ops
  // ("not_configured") when either is missing. Blank password = keep old one.
  const smtpPort =
    typeof body.smtpPort === "number" && Number.isInteger(body.smtpPort) && body.smtpPort > 0 && body.smtpPort < 65536
      ? body.smtpPort
      : null;

  // ---- Support agent ----
  // Numbers are clamped server-side (the form is advisory, the API is the
  // boundary). supportModel shares aiBaseUrl/aiApiKey — image-pipeline style.
  const supportHourlyLimit = clampNum(body.supportHourlyLimit, 10, 1, 1000);
  const supportMonthlyTokens = clampNum(body.supportMonthlyTokens, 100_000, 1000, 50_000_000);
  const supportMaxReplyTokens = clampNum(body.supportMaxReplyTokens, 900, 100, 8000);
  const supportHistoryTurns = clampNum(body.supportHistoryTurns, 12, 1, 50);
  const supportMaxMsgChars = clampNum(body.supportMaxMsgChars, 2000, 100, 8000);

  // URL-based locales (0.19.0): the deployment's default language. Validated
  // against the enabled locale registry — invalid values fall back to "en".
  const defaultLocale = sanitizeDefaultLocale(body.defaultLocale);

  return updateSystemSettings({
    aiBaseUrl: body.aiBaseUrl ?? null,
    aiApiKey,
    aiModel: body.aiModel ?? null,
    aiMaxTokensPerJob: maxTokens,
    aiTimeoutMs,
    umamiUrl: body.umamiUrl ?? null,
    umamiSiteId: body.umamiSiteId ?? null,
    mockPayment: body.mockPayment ?? true,
    aiMockDisabled: body.aiMockDisabled ?? false,
    quotaOverdraftTokens,
    imageProvider,
    imageModel: body.imageModel ?? null,
    maxImagesPerBuild: maxImages,
    paymentProvider,
    zarinpalMerchantId: merchant,
    zarinpalSandbox: body.zarinpalSandbox ?? true,
    rialPerUsd,
    smtpHost: (body.smtpHost ?? "").trim() || null,
    smtpPort,
    smtpUser: (body.smtpUser ?? "").trim() || null,
    smtpPass,
    smtpFrom: (body.smtpFrom ?? "").trim() || null,
    smtpSecure: body.smtpSecure ?? true,
    supportEnabled: body.supportEnabled ?? false,
    supportModel: (body.supportModel ?? "").trim() || null,
    supportSystemPrompt: (body.supportSystemPrompt ?? "").trim() || null,
    supportKnowledgeExtra: (body.supportKnowledgeExtra ?? "").trim() || null,
    supportHourlyLimit,
    supportMonthlyTokens,
    supportMaxReplyTokens,
    supportHistoryTurns,
    supportMaxMsgChars,
    defaultLocale,
  });
}

function clampNum(v: number | undefined, fallback: number, min: number, max: number): number {
  const n = typeof v === "number" && Number.isFinite(v) ? Math.floor(v) : fallback;
  return Math.min(max, Math.max(min, n));
}
