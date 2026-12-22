// AI gateway core — single entry point for every AI call in the platform.
// Falls back to deterministic mock generators when no real API is configured.
// Every call is quota-checked and written to the AiCall ledger.

import { db } from "@/lib/db";
import { getSystemSettings, isRealAiConfigured } from "./config";
import { assertQuota, QuotaExceededError } from "./quota";
import { estimateTokens, sanitizeDiff, sanitizeSpec } from "./spec";
import type { ChangePlanDiff, SiteSpec } from "./spec";
import { PLAN_SYSTEM, planUserPrompt, REVISION_SYSTEM, revisionUserPrompt, EXTEND_SYSTEM, extendUserPrompt, BUILD_SYSTEM } from "./prompts";
import { generateSiteSpec, type Intake } from "./mock/generate-site-spec";
import { planRevision } from "./mock/plan-revision";
import { planContentType } from "./mock/plan-content-type";

export { QuotaExceededError };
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
};

export type ChatResult = {
  text: string;
  inputTokens: number;
  outputTokens: number;
  provider: string;
};

const TIMEOUT_MS = 120_000;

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
  if (isRealAiConfigured(settings)) {
    result = await callRealApi(args, settings!);
  } else {
    result = callMock(args);
  }

  await db.aiCall.create({
    data: {
      userId: args.userId,
      siteId: args.siteId,
      purpose: args.purpose,
      model: settings?.aiModel ?? "mock",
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
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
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
      throw new Error(`AI API responded ${res.status}`);
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const text = data.choices?.[0]?.message?.content ?? "";
    return {
      text,
      inputTokens: data.usage?.prompt_tokens ?? estimateTokens(JSON.stringify(args.messages)),
      outputTokens: data.usage?.completion_tokens ?? estimateTokens(text),
      provider: settings.aiModel!,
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
      const payload = args.mockInput as { spec: SiteSpec; userMessage: string; sectionList: string } | undefined;
      if (!payload?.spec) throw new Error("Mock chat call requires mockInput.spec");
      const diff = planRevision(payload.spec, payload.userMessage, { sectionList: payload.sectionList });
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

// ---------- purpose-level helpers (validate + fallback to mock) ----------

export async function gatewayPlan(userId: string, siteId: string | undefined, intake: Intake, showcaseSpec?: unknown): Promise<SiteSpec> {
  const settings = await getSystemSettings();
  if (isRealAiConfigured(settings)) {
    try {
      const result = await chat({
        userId,
        siteId,
        purpose: "plan",
        jsonMode: true,
        maxTokens: Math.min(settings!.aiMaxTokensPerJob, 16000),
        messages: [
          { role: "system", content: PLAN_SYSTEM },
          { role: "user", content: planUserPrompt(JSON.stringify(intake), showcaseSpec ? JSON.stringify(showcaseSpec) : null) },
        ],
      });
      const spec = sanitizeSpec(JSON.parse(result.text));
      if (spec) return spec;
    } catch (e) {
      if (e instanceof QuotaExceededError) throw e;
      // fall through to mock on any API/validation failure
    }
  }
  // Mock path (also the fallback)
  const result = await chat({
    userId,
    siteId,
    purpose: "plan",
    messages: [{ role: "user", content: JSON.stringify(intake) }],
    mockInput: { intake, showcaseSpec },
  });
  const spec = sanitizeSpec(JSON.parse(result.text));
  if (!spec) throw new Error("Plan generation produced an invalid spec");
  return spec;
}

export async function gatewayRevision(
  userId: string,
  siteId: string,
  spec: SiteSpec,
  userMessage: string,
  sectionList: string
): Promise<ChangePlanDiff> {
  const settings = await getSystemSettings();
  if (isRealAiConfigured(settings)) {
    try {
      const result = await chat({
        userId,
        siteId,
        purpose: "chat",
        jsonMode: true,
        maxTokens: Math.min(settings!.aiMaxTokensPerJob, 4000),
        messages: [
          { role: "system", content: REVISION_SYSTEM },
          { role: "user", content: revisionUserPrompt(spec, userMessage, sectionList) },
        ],
      });
      const diff = sanitizeDiff(JSON.parse(result.text));
      if (diff) return diff;
    } catch (e) {
      if (e instanceof QuotaExceededError) throw e;
    }
  }
  const result = await chat({
    userId,
    siteId,
    purpose: "chat",
    messages: [{ role: "user", content: userMessage }],
    mockInput: { spec, userMessage, sectionList },
  });
  const diff = sanitizeDiff(JSON.parse(result.text));
  if (!diff) throw new Error("Revision planner produced an invalid diff");
  return diff;
}

export async function gatewayExtend(userId: string, siteId: string, spec: SiteSpec, description: string): Promise<ChangePlanDiff> {
  const settings = await getSystemSettings();
  if (isRealAiConfigured(settings)) {
    try {
      const result = await chat({
        userId,
        siteId,
        purpose: "extend",
        jsonMode: true,
        maxTokens: Math.min(settings!.aiMaxTokensPerJob, 4000),
        messages: [
          { role: "system", content: EXTEND_SYSTEM },
          { role: "user", content: extendUserPrompt(spec, description) },
        ],
      });
      const diff = sanitizeDiff(JSON.parse(result.text));
      if (diff) return diff;
    } catch (e) {
      if (e instanceof QuotaExceededError) throw e;
    }
  }
  const result = await chat({
    userId,
    siteId,
    purpose: "extend",
    messages: [{ role: "user", content: description }],
    mockInput: { spec, description },
  });
  const diff = sanitizeDiff(JSON.parse(result.text));
  if (!diff) throw new Error("Content-type planner produced an invalid diff");
  return diff;
}

/** Build-phase enrichment call (real API only; mock is a validated no-op). */
export async function gatewayBuildEnrich(userId: string, siteId: string, spec: SiteSpec): Promise<SiteSpec> {
  const settings = await getSystemSettings();
  if (isRealAiConfigured(settings)) {
    try {
      const result = await chat({
        userId,
        siteId,
        purpose: "build",
        jsonMode: true,
        maxTokens: Math.min(settings!.aiMaxTokensPerJob, 16000),
        messages: [
          { role: "system", content: BUILD_SYSTEM },
          { role: "user", content: JSON.stringify(spec) },
        ],
      });
      const enriched = sanitizeSpec(JSON.parse(result.text));
      if (enriched) return enriched;
    } catch (e) {
      if (e instanceof QuotaExceededError) throw e;
    }
  }
  // Mock: light deterministic validation pass (one ledger row for realism).
  await chat({
    userId,
    siteId,
    purpose: "build",
    messages: [{ role: "user", content: "validate site spec" }],
    mockInput: { spec },
  });
  return spec;
}
