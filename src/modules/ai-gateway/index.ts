// AI gateway core — single entry point for every AI call in the platform.
// Falls back to deterministic mock generators when no real API is configured.
// Every call is quota-checked and written to the AiCall ledger.
//
// Failure policy (do not regress):
// - No real API configured  → mock generator.
// - Real API fails at network/HTTP level (timeout, 5xx, DNS, non-JSON HTTP
//   envelope) → mock fallback (same as before).
// - Real API responds but the output cannot be parsed into a valid spec/diff
//   → AiOutputInvalidError ("AI_OUTPUT_INVALID", HTTP 502). NEVER a silent
//   mock fallback — users pay for the real model and must not be charged
//   mock results.
// - Mock generation never consumes the monthly quota (quota.ts ignores
//   provider="mock" ledger rows) and is refused entirely when the admin
//   kill-switch is on (MockDisabledError, "AI_MOCK_DISABLED", HTTP 503).
// - Quota errors always propagate.

import { db } from "@/lib/db";
import { getSystemSettings, isRealAiConfigured } from "./config";
import { assertQuota, QuotaExceededError } from "./quota";
import { estimateTokens, sanitizeDiff, sanitizeSpec } from "./spec";
import type { ChangePlanDiff, SiteSpec } from "./spec";
import { PLAN_SYSTEM, planUserPrompt, REVISION_SYSTEM, revisionUserPrompt, EXTEND_SYSTEM, extendUserPrompt, BUILD_SYSTEM, type RevisionChatMessage } from "./prompts";
import { generateSiteSpec, type Intake } from "./mock/generate-site-spec";
import { planRevision } from "./mock/plan-revision";
import { planContentType } from "./mock/plan-content-type";
import { extractJson } from "./extract-json";
import { AiApiError, AiOutputInvalidError, MockDisabledError } from "./errors";
import { effectiveMaxTokens, MAX_OUTPUT_TOKENS_HARD_CAP } from "./token-budget";
import { log } from "@/lib/logger";

export { QuotaExceededError };
export { AiApiError, AiOutputInvalidError, MockDisabledError };
export { extractJson, effectiveMaxTokens };
export { generateSiteSpec, planRevision, planContentType };
export type { Intake };
export type { SiteSpec, ChangePlanDiff };

export type GatewayPurpose = "plan" | "build" | "chat" | "extend";

export type GatewayMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type ChatArgs = {
  userId: string;
  siteId?: string;
  purpose: GatewayPurpose;
  messages: GatewayMessage[];
  maxTokens?: number;
  jsonMode?: boolean;
  /** Structured input consumed by the deterministic mock generator. */
  mockInput?: unknown;
  /**
   * Use the deterministic mock generator EVEN when a real API is configured.
   * Set by the purpose helpers' transport-failure fallback so a dead real API
   * can never be called twice for the same job.
   */
  forceMock?: boolean;
};

export type ChatResult = {
  text: string;
  inputTokens: number;
  outputTokens: number;
  provider: string;
  /** "stop" | "length" | … — "length" means the output was cut off mid-generation. */
  finishReason?: string | null;
};

// Per-call timeout comes from admin settings (Setting.aiTimeoutMs, Phase 3)
// with this floor as fallback for rows predating the column.
const DEFAULT_TIMEOUT_MS = 120_000;

/**
 * Core gateway call.
 * - Real API: POST {baseUrl}/chat/completions (OpenAI-compatible).
 * - Mock: deterministic generator for the given purpose.
 * Throws QuotaExceededError when the month's usage already covers the quota.
 */
export async function chat(args: ChatArgs): Promise<ChatResult> {
  await assertQuota(args.userId);

  const settings = await getSystemSettings();

  let result: ChatResult;
  if (!args.forceMock && isRealAiConfigured(settings)) {
    result = await callRealApi(args, settings!);
  } else {
    // Kill-switch (Phase 0): when the admin disables mock generation, refuse
    // with a transparent error instead of producing demo content — including
    // the transport-failure fallback path (forceMock).
    if (settings?.aiMockDisabled) throw new MockDisabledError();
    result = callMock(args);
  }

  await db.aiCall.create({
    data: {
      userId: args.userId,
      siteId: args.siteId,
      purpose: args.purpose,
      model: result.provider === "mock" ? "mock" : (settings?.aiModel ?? result.provider),
      provider: result.provider === "mock" ? "mock" : result.provider,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
    },
  });

  return result;
}

// ---------- real API ----------

async function callRealApi(args: ChatArgs, settings: NonNullable<Awaited<ReturnType<typeof getSystemSettings>>>): Promise<ChatResult> {
  const base = settings.aiBaseUrl!.replace(/\/$/, "");
  const body: Record<string, unknown> = {
    model: settings.aiModel,
    messages: args.messages,
    temperature: 0.7,
    max_tokens: args.maxTokens ?? settings.aiMaxTokensPerJob ?? 4096,
  };
  if (args.jsonMode) body.response_format = { type: "json_object" };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), settings.aiTimeoutMs ?? DEFAULT_TIMEOUT_MS);
  const startedAt = Date.now();
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.aiApiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new AiApiError(`AI API responded ${res.status}`);
    }
    // Read the body as text first so a non-JSON envelope (HTML error page,
    // plain text…) can be logged for the server without double-reading.
    const raw = await res.text();
    type OpenAiEnvelope = {
      choices?: { message?: { content?: string } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    let data: OpenAiEnvelope;
    try {
      data = JSON.parse(raw) as OpenAiEnvelope;
    } catch {
      // First ~120 chars of the raw body go to SERVER LOGS ONLY — never to users.
      log.error("ai-gateway", "non-JSON response from AI API", {
        httpStatus: res.status,
        head: raw.slice(0, 120).replace(/\s+/g, " "),
      });
      throw new AiApiError(`AI API returned a non-JSON response (HTTP ${res.status})`);
    }
    type OpenAiFinish = { finish_reason?: string | null };
    const finishReason = (data.choices?.[0] as OpenAiFinish | undefined)?.finish_reason ?? null;
    const text = data.choices?.[0]?.message?.content ?? "";
    log.info("ai-gateway", "real API call ok", {
      purpose: args.purpose,
      model: settings.aiModel,
      durationMs: Date.now() - startedAt,
      inputTokens: data.usage?.prompt_tokens,
      outputTokens: data.usage?.completion_tokens,
      finishReason,
    });
    return {
      text,
      inputTokens: data.usage?.prompt_tokens ?? estimateTokens(JSON.stringify(args.messages)),
      outputTokens: data.usage?.completion_tokens ?? estimateTokens(text),
      provider: settings.aiModel!,
      finishReason,
    };
  } finally {
    clearTimeout(timer);
  }
}

// ---------- mock ----------

function callMock(args: ChatArgs): ChatResult {
  const promptChars = args.messages.reduce((acc, m) => acc + m.content.length, 0);
  const inputTokens = estimateTokens(JSON.stringify(args.messages));

  let text = "";
  switch (args.purpose) {
    case "plan": {
      const payload = args.mockInput as { intake: Intake; showcaseSpec?: unknown } | undefined;
      if (!payload?.intake) throw new Error("Mock plan call requires mockInput.intake");
      const spec = generateSiteSpec(payload.intake, payload.showcaseSpec);
      text = JSON.stringify(spec);
      break;
    }
    case "chat": {
      const payload = args.mockInput as { spec: SiteSpec; userMessage: string; sectionList: string; recentMessages?: { role: "user" | "assistant"; content: string }[] } | undefined;
      if (!payload?.spec) throw new Error("Mock chat call requires mockInput.spec");
      const diff = planRevision(payload.spec, payload.userMessage, { sectionList: payload.sectionList, recentMessages: payload.recentMessages });
      text = JSON.stringify(diff);
      break;
    }
    case "extend": {
      const payload = args.mockInput as { spec: SiteSpec; description: string } | undefined;
      if (!payload?.spec) throw new Error("Mock extend call requires mockInput.spec");
      const diff = planContentType(payload.spec, payload.description);
      text = JSON.stringify(diff);
      break;
    }
    case "build": {
      // Build enrichment is a no-op for the mock (spec already complete).
      const payload = args.mockInput as { spec: SiteSpec } | undefined;
      text = JSON.stringify(payload?.spec ?? {});
      break;
    }
  }

  return {
    text,
    inputTokens,
    outputTokens: estimateTokens(text),
    provider: "mock",
  };
}

// ---------- shared real-path plumbing ----------

/**
 * Run a real-API chat call for a purpose and parse+sanitize its output.
 * - Network/HTTP failures (AiApiError) → returns null so the caller can use the
 *   mock fallback (pre-existing behavior for transport-level problems).
 * - Unparseable/invalid output → throws AiOutputInvalidError (AI_OUTPUT_INVALID,
 *   502) after logging a raw-text head + failure reason for the server console.
 * - Quota errors always propagate.
 */
async function realOutputOrThrow<T>(
  purpose: GatewayPurpose,
  userId: string,
  siteId: string | undefined,
  args: { messages: GatewayMessage[]; maxTokens: number; jsonMode?: boolean },
  sanitize: (parsed: unknown) => T | null
): Promise<T | null> {
  let result: ChatResult;
  try {
    result = await chat({ userId, siteId, purpose, ...args });
  } catch (e) {
    if (e instanceof QuotaExceededError) throw e;
    if (e instanceof AiOutputInvalidError) throw e;
    // AiApiError (or unexpected transport failure) → mock fallback downstream.
    log.warn("ai-gateway", "real API call failed — using mock fallback", {
      purpose,
      error: e instanceof Error ? e.message : String(e),
    });
    return null;
  }

  let parsed = extractJson(result.text);
  // Truncation self-heal: finish_reason="length" means the model hit the token
  // cap mid-JSON (often after burning tokens on reasoning). One retry with a
  // doubled cap — still bounded by the hard ceiling.
  if (parsed === null && result.finishReason === "length" && args.maxTokens < MAX_OUTPUT_TOKENS_HARD_CAP) {
    const retryTokens = Math.min(args.maxTokens * 2, MAX_OUTPUT_TOKENS_HARD_CAP);
    log.warn("ai-gateway", "output truncated at max_tokens — retrying with a doubled cap", {
      purpose,
      maxTokens: args.maxTokens,
      retryTokens,
      outputTokens: result.outputTokens,
    });
    result = await chat({ userId, siteId, purpose, ...args, maxTokens: retryTokens });
    parsed = extractJson(result.text);
  }
  if (parsed === null) {
    log.error("ai-gateway", "no parsable JSON in real-API output", {
      purpose,
      head: result.text.slice(0, 120).replace(/\s+/g, " "),
      finishReason: result.finishReason,
      outputTokens: result.outputTokens,
    });
    throw new AiOutputInvalidError();
  }
  const sanitized = sanitize(parsed);
  if (!sanitized) {
    log.error("ai-gateway", "JSON extracted but failed validation", {
      purpose,
      head: result.text.slice(0, 120).replace(/\s+/g, " "),
    });
    throw new AiOutputInvalidError();
  }
  return sanitized;
}

// ---------- purpose-level helpers ----------

export async function gatewayPlan(
  userId: string,
  siteId: string | undefined,
  intake: Intake,
  showcaseSpec?: unknown,
  referenceText?: string | null
): Promise<SiteSpec> {
  const settings = await getSystemSettings();
  if (isRealAiConfigured(settings)) {
    const spec = await realOutputOrThrow(
      "plan",
      userId,
      siteId,
      {
        jsonMode: true,
        maxTokens: effectiveMaxTokens(settings!.aiMaxTokensPerJob, "spec"),
        messages: [
          { role: "system", content: PLAN_SYSTEM },
          { role: "user", content: planUserPrompt(JSON.stringify(intake), showcaseSpec ? JSON.stringify(showcaseSpec) : null, referenceText) },
        ],
      },
      (parsed) => sanitizeSpec(parsed)
    );
    if (spec) return spec;
    // null → transport-level failure; mock fallback below.
  }
  // Mock path (also the transport-failure fallback — forceMock keeps a dead
  // real API from being called a second time).
  const result = await chat({
    userId,
    siteId,
    purpose: "plan",
    messages: [{ role: "user", content: JSON.stringify(intake) }],
    mockInput: { intake, showcaseSpec },
    forceMock: true,
  });
  const parsed = extractJson(result.text);
  const spec = parsed ? sanitizeSpec(parsed) : null;
  if (!spec) throw new Error("Plan generation produced an invalid spec");
  return spec;
}

export async function gatewayRevision(
  userId: string,
  siteId: string,
  spec: SiteSpec,
  userMessage: string,
  sectionList: string,
  recentMessages: RevisionChatMessage[] = []
): Promise<ChangePlanDiff> {
  const settings = await getSystemSettings();
  if (isRealAiConfigured(settings)) {
    const diff = await realOutputOrThrow(
      "chat",
      userId,
      siteId,
      {
        jsonMode: true,
        maxTokens: effectiveMaxTokens(settings!.aiMaxTokensPerJob, "diff"),
        messages: [
          { role: "system", content: REVISION_SYSTEM },
          { role: "user", content: revisionUserPrompt(spec, userMessage, sectionList, recentMessages) },
        ],
      },
      (parsed) => sanitizeDiff(parsed)
    );
    if (diff) return diff;
  }
  const result = await chat({
    userId,
    siteId,
    purpose: "chat",
    messages: [{ role: "user", content: userMessage }],
    mockInput: { spec, userMessage, sectionList, recentMessages },
    forceMock: true,
  });
  const parsed = extractJson(result.text);
  const diff = parsed ? sanitizeDiff(parsed) : null;
  if (!diff) throw new Error("Revision planner produced an invalid diff");
  return diff;
}

export async function gatewayExtend(userId: string, siteId: string, spec: SiteSpec, description: string): Promise<ChangePlanDiff> {
  const settings = await getSystemSettings();
  if (isRealAiConfigured(settings)) {
    const diff = await realOutputOrThrow(
      "extend",
      userId,
      siteId,
      {
        jsonMode: true,
        maxTokens: effectiveMaxTokens(settings!.aiMaxTokensPerJob, "diff"),
        messages: [
          { role: "system", content: EXTEND_SYSTEM },
          { role: "user", content: extendUserPrompt(spec, description) },
        ],
      },
      (parsed) => sanitizeDiff(parsed)
    );
    if (diff) return diff;
  }
  const result = await chat({
    userId,
    siteId,
    purpose: "extend",
    messages: [{ role: "user", content: description }],
    mockInput: { spec, description },
    forceMock: true,
  });
  const parsed = extractJson(result.text);
  const diff = parsed ? sanitizeDiff(parsed) : null;
  if (!diff) throw new Error("Content-type planner produced an invalid diff");
  return diff;
}

/** Build-phase enrichment call (real API only; mock is a validated no-op). */
export async function gatewayBuildEnrich(userId: string, siteId: string, spec: SiteSpec): Promise<SiteSpec> {
  const settings = await getSystemSettings();
  if (isRealAiConfigured(settings)) {
    const enriched = await realOutputOrThrow(
      "build",
      userId,
      siteId,
      {
        jsonMode: true,
        maxTokens: effectiveMaxTokens(settings!.aiMaxTokensPerJob, "spec"),
        messages: [
          { role: "system", content: BUILD_SYSTEM },
          { role: "user", content: JSON.stringify(spec) },
        ],
      },
      (parsed) => sanitizeSpec(parsed)
    );
    if (enriched) return enriched;
  }
  // Mock: light deterministic validation pass (one ledger row for realism).
  await chat({
    userId,
    siteId,
    purpose: "build",
    messages: [{ role: "user", content: "validate site spec" }],
    mockInput: { spec },
    forceMock: true,
  });
  return spec;
}
