// AI gateway core — single entry point for every AI call in the platform.
// Falls back to deterministic mock generators when no real API is configured.
// Every call is quota-checked and written to the AiCall ledger.
//
// Failure policy (do not regress):
// - No real API configured  → mock generator.
// - Real API fails at network/HTTP level (timeout, 5xx, DNS, non-JSON HTTP
//   envelope) → mock fallback (same as before). The provider's own error body
//   is logged (server logs) and carried as a compact hint in the AiApiError.
// - Real API fails AND the kill-switch is on → AiProviderFailedError
//   ("AI_PROVIDER_FAILED", HTTP 502, job-level transient retry). NEVER the
//   "no real AI provider is configured" message — that would be factually
//   wrong when a provider is configured but down.
// - Real API responds but the output cannot be parsed into a valid spec/diff
//   → AiOutputInvalidError ("AI_OUTPUT_INVALID", HTTP 502). NEVER a silent
//   mock fallback — users pay for the real model and must not be charged
//   mock results.
// - Mock generation never consumes the monthly quota (quota.ts ignores
//   provider="mock" ledger rows) and is refused entirely when the admin
//   kill-switch is on AND no real provider is configured (MockDisabledError,
//   "AI_MOCK_DISABLED", HTTP 503).
// - Quota errors always propagate.

import { db } from "@/lib/db";
import { getSystemSettings, isRealAiConfigured } from "./config";
import { assertQuotaForCall, QuotaExceededError } from "./quota";
import { estimateTokens, sanitizeDiff, sanitizeSpec } from "./spec";
import type { ChangePlanDiff, SiteSpec } from "./spec";
import { defaultWidgets, deriveBlueprint, engineFromSpec, type SiteBlueprint } from "./blueprint";
import { PLAN_SYSTEM, planUserPrompt, REVISION_SYSTEM, revisionUserPrompt, EXTEND_SYSTEM, extendUserPrompt, BUILD_SYSTEM, BUILD_PAGE_SYSTEM, type RevisionChatMessage } from "./prompts";
import type { RevisionEditorContext } from "@/modules/editor/refs";
import { generateSiteSpec, type Intake } from "./mock/generate-site-spec";
import { planRevision } from "./mock/plan-revision";
import { planContentType } from "./mock/plan-content-type";
import { extractJson } from "./extract-json";
import { collectLocaleIssues, planLocaleFeedback } from "./locale-guard";
import { AiApiError, AiOutputInvalidError, MockDisabledError, AiProviderFailedError } from "./errors";
import { effectiveMaxTokens, MAX_OUTPUT_TOKENS_HARD_CAP } from "./token-budget";
import { widgetSlotPromptSection } from "@/widgets/registry";
import type { StaticSlotRefInfo } from "@/modules/media/slot-refs";
import { log } from "@/lib/logger";

export { QuotaExceededError };
export { AiApiError, AiOutputInvalidError, MockDisabledError, AiProviderFailedError };
export { extractJson, effectiveMaxTokens };
export { generateSiteSpec, planRevision, planContentType };
export * from "./blueprint";
export type { Intake };
export type { SiteSpec, ChangePlanDiff };

export type GatewayPurpose = "plan" | "build" | "chat" | "extend" | "support";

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
  /** Owning build/plan job — written to the AiCall ledger for per-job cost analysis. */
  jobId?: string;
  /** Structured input consumed by the deterministic mock generator. */
  mockInput?: unknown;
  /**
   * Use the deterministic mock generator EVEN when a real API is configured.
   * Set by the purpose helpers' transport-failure fallback so a dead real API
   * can never be called twice for the same job.
   */
  forceMock?: boolean;
  /**
   * Model override (support agent): the support chat uses
   * Setting.supportModel while sharing aiBaseUrl/aiApiKey with the builder
   * model. Written to the AiCall ledger so per-purpose cost stays readable.
   */
  model?: string;
  /**
   * Refuse the deterministic mock fallback. The support agent sets this — a
   * scripted mock answering real customers is worse than a transparent
   * "temporarily unavailable" error the UI turns into "open a ticket".
   */
  noMock?: boolean;
};

export type ChatResult = {
  text: string;
  inputTokens: number;
  outputTokens: number;
  provider: string;
  /** "stop" | "length" | … — "length" means the output was cut off mid-generation. */
  finishReason?: string | null;
};

// Per-call timeout comes from admin settings (Setting.aiTimeoutMs, Phase 3).
// The fallback floor is PURPOSE-AWARE (incident 2026-12-25: Kimi K3 needs
// ~90–200 s for a full stylesheet; the flat 120 s default aborted the design
// call mid-generation, and the abort was then mis-reported as
// AI_MOCK_DISABLED "no provider configured"): generation-scale purposes
// (plan/build) get 300 s, small operations (chat/extend) keep 120 s.
const DEFAULT_TIMEOUT_MS = 120_000;
const GENERATION_TIMEOUT_MS = 300_000;

function defaultTimeoutFor(purpose: GatewayPurpose): number {
  return purpose === "plan" || purpose === "build" ? GENERATION_TIMEOUT_MS : DEFAULT_TIMEOUT_MS;
}

/**
 * Core gateway call.
 * - Real API: POST {baseUrl}/chat/completions (OpenAI-compatible).
 * - Mock: deterministic generator for the given purpose.
 * Quota: soft-overdraft policy (quota.ts) — the call is refused only when
 * usage is past quota + overage grace; calls that start in the overdraft
 * zone are metered with overdraft=true (real calls only).
 * SUPPORT purpose: quota is enforced by modules/support/quota.ts against the
 * SEPARATE support budgets (messages + tokens per plan), so this call skips
 * the builder-quota gate — and support tokens are excluded from the builder
 * quota's usage sum (quota.ts). noMock=true refuses the mock fallback.
 */
export async function chat(args: ChatArgs): Promise<ChatResult> {
  const overQuotaAtStart = args.purpose === "support" ? false : (await assertQuotaForCall(args.userId)).overdraft;

  const settings = await getSystemSettings();

  let result: ChatResult;
  if (!args.forceMock && isRealAiConfigured(settings)) {
    result = await callRealApi(args, settings!);
  } else if (args.noMock) {
    // Support path: never fall back to the mock generator — surface the real
    // cause instead (not configured vs provider down) so the UI can say
    // "temporarily unavailable — open a ticket" honestly.
    throw new AiApiError(
      isRealAiConfigured(settings)
        ? "AI provider call failed — support is temporarily unavailable"
        : "Support model is not configured",
      isRealAiConfigured(settings) ? 502 : 503
    );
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
      model: result.provider === "mock" ? "mock" : (args.model ?? settings?.aiModel ?? result.provider),
      provider: result.provider === "mock" ? "mock" : result.provider,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      // Overdraft metering is a REAL-call concept: mock rows never count
      // toward quota, so they must never pollute overage analytics either.
      overdraft: result.provider !== "mock" && overQuotaAtStart,
      finishReason: result.finishReason ? result.finishReason.slice(0, 30) : null,
      jobId: args.jobId ?? null,
    },
  });

  return result;
}

// ---------- real API ----------

async function callRealApi(args: ChatArgs, settings: NonNullable<Awaited<ReturnType<typeof getSystemSettings>>>): Promise<ChatResult> {
  const base = settings.aiBaseUrl!.replace(/\/$/, "");
  // Support calls override the model NAME only (same baseUrl/key — the image
  // pipeline follows the same pattern). The non-null assertion mirrors the
  // original contract: chat() reaches callRealApi only when the provider is
  // fully configured (aiModel set) or the support module passed an override.
  const model = args.model ?? settings.aiModel!;
  const body: Record<string, unknown> = {
    model,
    messages: args.messages,
    temperature: args.purpose === "support" ? 0.4 : 0.7,
    max_tokens: args.maxTokens ?? settings.aiMaxTokensPerJob ?? 4096,
  };
  if (args.jsonMode) body.response_format = { type: "json_object" };

  const controller = new AbortController();
  // 120000 is the LEGACY flat default (schema @default(120000) + the old form
  // default) — stored in existing DB rows without a deliberate admin choice.
  // Treat exactly that value as "unset" so generation-scale purposes get the
  // 300 s floor; any other stored value is an explicit admin decision.
  const storedTimeout = settings.aiTimeoutMs;
  const timeoutMs =
    !storedTimeout || storedTimeout === DEFAULT_TIMEOUT_MS
      ? defaultTimeoutFor(args.purpose)
      : storedTimeout;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = Date.now();
  try {
    // The request body is mutable across attempts: when the provider REJECTS
    // response_format (some OpenAI-compatible relays answer HTTP 400/422 for
    // models without JSON mode), the call is retried ONCE without it instead
    // of failing the whole purpose. A wrong retry never masks the real error:
    // if the second attempt also fails, ITS error (the accurate one) is thrown.
    let request_body = body;
    let res: Response;
    for (let attempt = 0; ; attempt++) {
      let r: Response;
      try {
        r = await fetch(`${base}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${settings.aiApiKey}`,
          },
          body: JSON.stringify(request_body),
          signal: controller.signal,
        });
      } catch (e) {
        // An abort here is OUR OWN timeout firing (the only abort source) —
        // say so plainly. The raw fetch abort text ("This operation was
        // aborted") reads like a infrastructure fault and hides the fix
        // (raise Setting.aiTimeoutMs).
        if (controller.signal.aborted) {
          throw new AiApiError(
            `AI API call timed out after ${Math.round(timeoutMs / 1000)}s (slow model or large output — raise Setting.aiTimeoutMs if this recurs)`
          );
        }
        throw new AiApiError(`AI API network error: ${e instanceof Error ? e.message : String(e)}`);
      }
      if (!r.ok && attempt === 0 && request_body.response_format && (r.status === 400 || r.status === 422)) {
        let head0 = "";
        try {
          head0 = (await r.text()).slice(0, 300).replace(/\s+/g, " ").trim();
        } catch {
          head0 = "";
        }
        log.warn("ai-gateway", "provider rejected response_format — retrying without JSON mode", {
          purpose: args.purpose,
          model,
          httpStatus: r.status,
          bodyHead: head0,
        });
        const { response_format: _dropped, ...withoutJsonMode } = request_body;
        request_body = withoutJsonMode;
        continue;
      }
      res = r;
      break;
    }
    if (!res.ok) {
      // Read the provider's own error body — it is the single most useful
      // diagnostic (e.g. "no providers available for this model", quota
      // exhaustion, relay overload) and was previously discarded, which made
      // incidents like a persistent HTTP 503 undiagnosable from the logs.
      let bodyHead = "";
      try {
        bodyHead = (await res.text()).slice(0, 300).replace(/\s+/g, " ").trim();
      } catch {
        bodyHead = "";
      }
      if (bodyHead) {
        // Server logs only — never rendered to end users unfiltered.
        log.error("ai-gateway", "AI API responded with an error", {
          purpose: args.purpose,
          httpStatus: res.status,
          baseUrl: base,
          model,
          durationMs: Date.now() - startedAt,
          bodyHead,
        });
      }
      // The compact hint travels with the error into the job log / kill-switch
      // failure message. Provider bodies never echo our credentials.
      const hint = bodyHead ? ` — ${bodyHead.slice(0, 160)}` : "";
      throw new AiApiError(`AI API responded ${res.status}${hint}`, res.status);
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
      model,
      durationMs: Date.now() - startedAt,
      inputTokens: data.usage?.prompt_tokens,
      outputTokens: data.usage?.completion_tokens,
      finishReason,
    });
    return {
      text,
      inputTokens: data.usage?.prompt_tokens ?? estimateTokens(JSON.stringify(args.messages)),
      outputTokens: data.usage?.completion_tokens ?? estimateTokens(text),
      provider: model,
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
      const payload = args.mockInput as { spec: SiteSpec; userMessage: string; sectionList: string; recentMessages?: { role: "user" | "assistant"; content: string }[]; editorContext?: RevisionEditorContext } | undefined;
      if (!payload?.spec) throw new Error("Mock chat call requires mockInput.spec");
      const diff = planRevision(payload.spec, payload.userMessage, { sectionList: payload.sectionList, recentMessages: payload.recentMessages, editorContext: payload.editorContext });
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
  args: { messages: GatewayMessage[]; maxTokens: number; jsonMode?: boolean; jobId?: string },
  sanitize: (parsed: unknown) => T | null
): Promise<T | null> {
  let result: ChatResult;
  try {
    result = await chat({ userId, siteId, purpose, ...args });
  } catch (e) {
    if (e instanceof QuotaExceededError) throw e;
    if (e instanceof AiOutputInvalidError) throw e;
    const cause = e instanceof Error ? e.message : String(e);
    // Kill-switch on + real call failed → the accurate error is "the provider
    // failed", NOT MockDisabledError's "no real AI provider is configured"
    // (a provider IS configured — that is exactly why the real call happened).
    // Production incident 2026-12-25: a provider that answers HTTP 503 to
    // every completion produced "AI_MOCK_DISABLED: no real AI provider is
    // configured", which sent the admin chasing the wrong cause.
    try {
      const s = await getSystemSettings();
      if (s?.aiMockDisabled) throw new AiProviderFailedError(cause);
    } catch (inner) {
      if (inner instanceof AiProviderFailedError) throw inner;
      // settings read failed — fall through to the legacy mock-fallback path
    }
    // AiApiError (or unexpected transport failure) → mock fallback downstream.
    log.warn("ai-gateway", "real API call failed — using mock fallback", {
      purpose,
      error: cause,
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

/**
 * PLAN stage output (ENGINE-PIVOT P1): the model returns the transitional
 * SiteSpec PLUS the blueprint extras (engine / brief / widgets). Both shapes
 * are accepted for resilience: the enveloped { spec, engine, brief, widgets }
 * object and a bare spec (then the blueprint extras fall back to defaults).
 */
export type PlanResult = { spec: SiteSpec; blueprint: SiteBlueprint };

function planResultFromParsed(parsed: unknown): PlanResult | null {
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && "spec" in (parsed as Record<string, unknown>)) {
    const env = parsed as Record<string, unknown>;
    const spec = sanitizeSpec(env.spec);
    if (!spec) return null;
    return { spec, blueprint: deriveBlueprint(spec, env) };
  }
  // Bare spec (legacy shape or mock) — blueprint derived with deterministic
  // widget defaults + the deterministic engine heuristic (ENGINE-PIVOT P5:
  // app-like needs select react; everything else stays static) so mock and
  // real output have the same shape.
  const spec = sanitizeSpec(parsed);
  if (!spec) return null;
  return {
    spec,
    blueprint: deriveBlueprint(spec, { engine: engineFromSpec(spec), widgets: defaultWidgets(spec) }),
  };
}

export async function gatewayPlan(
  userId: string,
  siteId: string | undefined,
  intake: Intake,
  showcaseSpec?: unknown,
  referenceText?: string | null,
  jobId?: string,
  /** VARIETY DEAL block from ai-gateway/variety.ts (anti-convergence). */
  varietyBlock?: string | null
): Promise<PlanResult> {
  const settings = await getSystemSettings();
  if (isRealAiConfigured(settings)) {
    const userContent = planUserPrompt(
      JSON.stringify(intake),
      showcaseSpec ? JSON.stringify(showcaseSpec) : null,
      referenceText,
      varietyBlock
    );
    const plan = await realOutputOrThrow(
      "plan",
      userId,
      siteId,
      {
        jsonMode: true,
        jobId,
        maxTokens: effectiveMaxTokens(settings!.aiMaxTokensPerJob, "spec"),
        messages: [
          { role: "system", content: PLAN_SYSTEM },
          { role: "user", content: userContent },
        ],
      },
      planResultFromParsed
    );
    if (plan) {
      // Locale guard (bug fix 2026-12-27): a brief in another language than
      // the site locale can leak into structural labels (seen live: Persian
      // content-type tabs on an English site's dashboard). The prompt now
      // carries hard LANGUAGE RULES; when the model violates them anyway we
      // run exactly ONE bounded repair retry with per-field feedback. The
      // retry never fails the build: any failure keeps the original plan and
      // the mixing is logged truthfully. Mock output is a locale-resolved
      // fixture — the guard only runs on the real path.
      const issues = collectLocaleIssues(plan.spec, plan.blueprint.widgets);
      if (issues.length > 0) {
        log.warn("ai-gateway", "plan output mixes languages — one bounded repair retry", {
          siteId,
          locale: plan.spec.locale,
          issues: issues.length,
          sample: issues.slice(0, 3).map((i) => i.path),
        });
        try {
          const repaired = await realOutputOrThrow(
            "plan",
            userId,
            siteId,
            {
              jsonMode: true,
              jobId,
              maxTokens: effectiveMaxTokens(settings!.aiMaxTokensPerJob, "spec"),
              messages: [
                { role: "system", content: PLAN_SYSTEM },
                { role: "user", content: `${userContent}\n\n${planLocaleFeedback(issues, plan.spec.locale)}` },
              ],
            },
            planResultFromParsed
          );
          if (repaired) {
            const left = collectLocaleIssues(repaired.spec, repaired.blueprint.widgets);
            if (left.length === 0 || left.length < issues.length) {
              log.info("ai-gateway", "locale repair retry accepted", {
                siteId,
                before: issues.length,
                after: left.length,
              });
              return repaired;
            }
            log.warn("ai-gateway", "locale repair retry did not improve — keeping original plan", {
              siteId,
              before: issues.length,
              after: left.length,
            });
          }
        } catch (e) {
          if (e instanceof QuotaExceededError) throw e;
          log.warn("ai-gateway", "locale repair retry failed — keeping original plan", {
            siteId,
            error: e instanceof Error ? e.message : String(e),
          });
        }
      }
      return plan;
    }
    // null → transport-level failure; mock fallback below.
  }
  // Mock path (also the transport-failure fallback — forceMock keeps a dead
  // real API from being called a second time).
  const result = await chat({
    userId,
    siteId,
    purpose: "plan",
    jobId,
    messages: [{ role: "user", content: JSON.stringify(intake) }],
    mockInput: { intake, showcaseSpec },
    forceMock: true,
  });
  const parsed = extractJson(result.text);
  const plan = parsed ? planResultFromParsed(parsed) : null;
  if (!plan) throw new Error("Plan generation produced an invalid spec");
  return plan;
}

export async function gatewayRevision(
  userId: string,
  siteId: string,
  spec: SiteSpec,
  userMessage: string,
  sectionList: string,
  recentMessages: RevisionChatMessage[] = [],
  jobId?: string,
  editorContext?: RevisionEditorContext
): Promise<ChangePlanDiff> {
  const settings = await getSystemSettings();
  if (isRealAiConfigured(settings)) {
    const diff = await realOutputOrThrow(
      "chat",
      userId,
      siteId,
      {
        jsonMode: true,
        jobId,
        maxTokens: effectiveMaxTokens(settings!.aiMaxTokensPerJob, "diff"),
        messages: [
          { role: "system", content: REVISION_SYSTEM },
          { role: "user", content: revisionUserPrompt(spec, userMessage, sectionList, recentMessages, editorContext) },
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
    jobId,
    messages: [{ role: "user", content: userMessage }],
    mockInput: { spec, userMessage, sectionList, recentMessages, editorContext },
    forceMock: true,
  });
  const parsed = extractJson(result.text);
  const diff = parsed ? sanitizeDiff(parsed) : null;
  if (!diff) throw new Error("Revision planner produced an invalid diff");
  return diff;
}

export async function gatewayExtend(userId: string, siteId: string, spec: SiteSpec, description: string, jobId?: string): Promise<ChangePlanDiff> {
  const settings = await getSystemSettings();
  if (isRealAiConfigured(settings)) {
    const diff = await realOutputOrThrow(
      "extend",
      userId,
      siteId,
      {
        jsonMode: true,
        jobId,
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
    jobId,
    messages: [{ role: "user", content: description }],
    mockInput: { spec, description },
    forceMock: true,
  });
  const parsed = extractJson(result.text);
  const diff = parsed ? sanitizeDiff(parsed) : null;
  if (!diff) throw new Error("Content-type planner produced an invalid diff");
  return diff;
}

/**
 * Build-phase enrichment (Phase 5: page-by-page agent with bounded parallelism).
 * When a real API is configured, each PAGE of the spec is enriched in its own
 * call (concurrency capped) — small outputs, independent sanitization:
 * - a page whose call fails (transport, invalid output) KEEPS its current
 *   content and is counted in `failed` — one bad page can no longer fail the
 *   whole build (mitigates the whole-spec AI_OUTPUT_INVALID failure mode);
 * - brand/design/nav/footer/contentTypes always come from the ORIGINAL spec
 *   (the per-page model cannot alter global state).
 * Without a real API the mock path is a validated no-op, as before.
 */
export type BuildEnrichStats = {
  pages: number;
  enriched: number;
  failed: number;
  durationMs: number;
};

export async function gatewayBuildEnrich(
  userId: string,
  siteId: string,
  spec: SiteSpec,
  jobId?: string
): Promise<{ spec: SiteSpec; stats: BuildEnrichStats }> {
  const startedAt = Date.now();
  const settings = await getSystemSettings();
  if (isRealAiConfigured(settings)) {
    const concurrency = Math.min(3, Math.max(1, spec.pages.length));
    let cursor = 0;
    const enrichedPages = new Map<number, SiteSpec["pages"][number]>();
    let failed = 0;

    const worker = async () => {
      while (cursor < spec.pages.length) {
        const index = cursor++;
        const page = spec.pages[index];
        try {
          const enriched = await realOutputOrThrow<SiteSpec["pages"][number]>(
            "build",
            userId,
            siteId,
            {
              jsonMode: true,
              jobId,
              maxTokens: effectiveMaxTokens(settings!.aiMaxTokensPerJob, "spec"),
              messages: [
                { role: "system", content: BUILD_PAGE_SYSTEM },
                {
                  role: "user",
                  content: JSON.stringify({
                    brand: spec.brand,
                    design: spec.design ?? null,
                    locale: spec.locale,
                    page,
                  }),
                },
              ],
            },
            (parsed) => {
              // Accept either the bare page object or { page: {...} }.
              const rawPage =
                parsed && typeof parsed === "object" && !Array.isArray(parsed) &&
                typeof (parsed as { page?: unknown }).page === "object"
                  ? (parsed as { page: unknown }).page
                  : parsed;
              // Sanitize through the full-spec validator with a single page.
              const probe = sanitizeSpec({
                version: 1,
                locale: spec.locale,
                brand: spec.brand,
                design: spec.design,
                nav: spec.nav,
                pages: [rawPage],
                footer: spec.footer,
              });
              return probe && probe.pages.length === 1 ? probe.pages[0] : null;
            }
          );
          if (enriched) {
            enrichedPages.set(index, enriched);
          } else {
            // Transport-level failure → keep the original page (the mock
            // enrichment was always a no-op, so nothing is lost).
            failed += 1;
          }
        } catch (e) {
          // Deterministic per-page failure (invalid output) — the page keeps
          // its current content; quota errors must still propagate.
          if (e instanceof QuotaExceededError) throw e;
          failed += 1;
          log.error("ai-gateway", "per-page enrichment failed — page kept as-is", {
            siteId,
            pageSlug: page.slug,
            error: e instanceof Error ? e.message : String(e),
          });
        }
      }
    };

    await Promise.all(Array.from({ length: concurrency }, () => worker()));

    const pages = spec.pages.map((p, i) => enrichedPages.get(i) ?? p);
    const next: SiteSpec = { ...spec, pages };
    const stats: BuildEnrichStats = {
      pages: spec.pages.length,
      enriched: enrichedPages.size,
      failed,
      durationMs: Date.now() - startedAt,
    };
    log.info("ai-gateway", "page-by-page enrichment done", { siteId, ...stats });
    return { spec: next, stats };
  }

  // Mock: light deterministic validation pass (one ledger row for realism).
  await chat({
    userId,
    siteId,
    purpose: "build",
    jobId,
    messages: [{ role: "user", content: "validate site spec" }],
    mockInput: { spec },
    forceMock: true,
  });
  return {
    spec,
    stats: { pages: spec.pages.length, enriched: 0, failed: 0, durationMs: Date.now() - startedAt },
  };
}

// ---------- ENGINE-PIVOT P2: static engine (agent writes real HTML/CSS) ----------
//
// Resilience policy mirrors the page-by-page enrich path (build purpose):
// transport-level failures and invalid per-part outputs DEGRADE to the
// deterministic mock instead of failing the build — every fallback is counted
// and surfaced in the build log/result, never silent. Quota errors propagate.

import { sanitizeStaticCss, sanitizeStaticHtml } from "@/modules/bundle/sanitize";
import { mockAppJs, mockDesignCss } from "@/modules/bundle/tokens-css";
import { generateStaticBundleMock, mockStaticPage } from "./mock/generate-static-bundle";
import { mockReactPage } from "./mock/generate-react-pages";
import {
  STATIC_DESIGN_SYSTEM,
  STATIC_PAGE_SYSTEM,
  REACT_PAGE_SYSTEM,
  staticDesignUserPrompt,
  staticPageUserPrompt,
  reactPageUserPrompt,
} from "./prompts";

export type StaticDesignResult = {
  css: string;
  js: string;
  provider: string;
  /** true → the deterministic design was used (transport failure / invalid output). */
  fallback: boolean;
};

export type StaticPageResult = {
  slug: string;
  html: string;
  /** true → deterministic page used instead of the model's page. */
  fallback: boolean;
};

export type StaticBuildResult = {
  css: string;
  js: string;
  pageHtml: Record<string, string>;
  home: string;
  provider: string;
  stats: {
    pages: number;
    generated: number;
    fallbacks: number;
    designFallback: boolean;
    durationMs: number;
  };
};

const MIN_HTML_CHARS = 300;

function validStaticHtml(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const clean = sanitizeStaticHtml(raw);
  // A fragment is tolerated (the extractor is lenient); empty/garbage is not.
  return clean.trim().length >= MIN_HTML_CHARS && clean.includes("<") ? clean : null;
}

function validStaticCss(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const clean = sanitizeStaticCss(raw);
  return clean.trim().length >= 100 && clean.includes("{") ? clean : null;
}

export type StaticMediaRef = { url: string; alt: string };

function navLineOf(bp: SiteBlueprint): string {
  return bp.pages.map((p) => `${p.path} (${p.navLabel ?? p.title ?? p.path})`).join(", ");
}

/**
 * DESIGN phase: one shared stylesheet (+ optional site script) for the whole
 * site. Mock → token-derived CSS; real → model CSS after sanitization.
 */
export async function gatewayStaticDesign(
  userId: string,
  siteId: string,
  bp: SiteBlueprint,
  spec: SiteSpec,
  media: StaticMediaRef[],
  jobId?: string
): Promise<StaticDesignResult> {
  const settings = await getSystemSettings();
  if (isRealAiConfigured(settings)) {
    try {
      const design = await realOutputOrThrow<{ css: string; js: string }>(
        "build",
        userId,
        siteId,
        {
          jsonMode: true,
          jobId,
          maxTokens: effectiveMaxTokens(settings!.aiMaxTokensPerJob, "spec"),
          messages: [
            { role: "system", content: STATIC_DESIGN_SYSTEM },
            {
              role: "user",
              content: staticDesignUserPrompt({
                blueprintJson: JSON.stringify(bp),
                brand: spec.brand,
                brief: bp.brief,
                pageList: navLineOf(bp),
                locale: bp.locale,
                mediaUrls: media.map((m) => m.url),
                direction: bp.direction ?? null,
              }),
            },
          ],
        },
        (parsed) => {
          const css = validStaticCss((parsed as { css?: unknown })?.css);
          if (!css) return null;
          const jsRaw = (parsed as { js?: unknown }).js;
          const js = typeof jsRaw === "string" && jsRaw.trim() ? jsRaw.trim() : mockAppJs(bp.tokens.design.motion);
          return { css, js };
        }
      );
      if (design) return { css: design.css, js: design.js, provider: "model", fallback: false };
    } catch (e) {
      if (e instanceof QuotaExceededError) throw e;
      // Provider failed while the kill-switch forbids the mock: rethrow the
      // TRUTHFUL error — swallowing it here made the forced-mock path below
      // throw MockDisabledError ("no real AI provider is configured"), which
      // is factually wrong (a provider IS configured) and non-transient, so
      // the build died with no retry (incident 2026-12-25). AiProviderFailedError
      // is transient — the queue retries with backoff.
      if (e instanceof AiProviderFailedError) throw e;
      log.warn("ai-gateway", "static design call failed — deterministic design fallback", {
        siteId,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  }
  // Mock (and real-API transport/invalid fallback): deterministic token CSS.
  await chat({
    userId,
    siteId,
    purpose: "build",
    jobId,
    messages: [{ role: "user", content: "static design" }],
    mockInput: { spec },
    forceMock: true,
  });
  return {
    css: mockDesignCss(bp),
    js: mockAppJs(bp.tokens.design.motion),
    provider: "mock",
    fallback: true,
  };
}

/**
 * PAGE phase (one document per page). Real invalid output → deterministic
 * fallback page for THAT page only (counted, never silent).
 */
export async function gatewayStaticPage(
  userId: string,
  siteId: string,
  bp: SiteBlueprint,
  spec: SiteSpec,
  slug: string,
  design: { css: string; js: string },
  media: StaticMediaRef[],
  repairIssues?: string[],
  jobId?: string,
  /** Page-scoped image slots (roadmap V2): the page references them via
   *  sf-media:slot: refs; the build resolves them after the parallel
   *  image pipeline finishes. Omit for the deterministic preview path. */
  imageSlots?: StaticSlotRefInfo[],
  /** DESIGN POLISH round: slop-lint findings (bundle/sloplint.ts). */
  polishIssues?: string[]
): Promise<StaticPageResult> {
  const settings = await getSystemSettings();
  const page = bp.pages.find((p) => p.path === slug);
  if (!page) throw new Error("STATIC_PAGE_NOT_IN_BLUEPRINT");
  const specPage = spec.pages.find((p) => p.slug === slug);
  if (isRealAiConfigured(settings)) {
    try {
      const pageResult = await realOutputOrThrow<{ html: string }>(
        "build",
        userId,
        siteId,
        {
          jsonMode: true,
          jobId,
          maxTokens: effectiveMaxTokens(settings!.aiMaxTokensPerJob, "spec"),
          messages: [
            { role: "system", content: STATIC_PAGE_SYSTEM },
            {
              role: "user",
              content: staticPageUserPrompt({
                pageSlug: slug,
                pageTitle: page.title,
                seo: page.seo ?? null,
                nav: navLineOf(bp),
                brand: spec.brand,
                brief: bp.brief,
                locale: bp.locale,
                contentOutline: specPage ? { title: specPage.title, sections: specPage.sections } : { title: page.title },
                mediaUrls: media.map((m) => `${m.url} (${m.alt})`),
                imageSlots: (imageSlots ?? []).map((s) => `${s.ref} — ${s.alt} (${s.aspect})`),
                siblingPages: bp.pages.map((p) => p.path),
                cssSummary: `${design.css.length} bytes, defines the :root token variables and the sf-* structural classes`,
                widgetSlots: widgetSlotPromptSection(
                  bp.widgets.filter((w) => w.pagePath === slug),
                  bp.locale
                ),
                repairIssues: repairIssues?.length ? repairIssues : undefined,
                polishIssues: polishIssues?.length ? polishIssues : undefined,
                direction: bp.direction ?? null,
              }),
            },
          ],
        },
        (parsed) => {
          const html = validStaticHtml((parsed as { html?: unknown })?.html);
          return html ? { html } : null;
        }
      );
      if (pageResult) return { slug, html: pageResult.html, fallback: false };
    } catch (e) {
      if (e instanceof QuotaExceededError) throw e;
      // Truthful transient error must reach the queue (see gatewayStaticDesign).
      if (e instanceof AiProviderFailedError) throw e;
      log.warn("ai-gateway", "static page call failed — deterministic page fallback", {
        siteId,
        pageSlug: slug,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  }
  return { slug, html: mockStaticPage(bp, spec, slug), fallback: true };
}

// ---------- ENGINE-PIVOT P5: react engine gateway ----------

export type ReactPageResult = {
  slug: string;
  tsx: string;
  /** true → deterministic page used instead of the model's page. */
  fallback: boolean;
};

const MIN_TSX_CHARS = 200;

/** Structural validation of an agent TSX page module (cheap, no compile). */
function validReactTsx(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const tsx = raw.trim();
  if (tsx.length < MIN_TSX_CHARS) return null;
  if (!/export\s+default/.test(tsx)) return null;
  // Only react/react-dom imports — no packages, no relative, no http imports.
  const importRe = /(?:^|[;\s])import\s+(?:[\w*{},\s]+from\s+)?["']([^"']+)["']/g;
  for (const m of tsx.matchAll(importRe)) {
    const src = m[1];
    if (src === "react" || src === "react-dom" || src === "react-dom/client") continue;
    if (src.startsWith(".")) return null;
    if (/^https?:/i.test(src)) return null;
    return null;
  }
  // No absolute external requests in code (runtime VERIFY enforces for real;
  // this keeps obvious offenders off the bundle before it is built).
  if (/fetch\s*\(\s*["']https?:\/\//i.test(tsx)) return null;
  return tsx;
}

/**
 * REACT PAGE phase (one TSX module per page). Real invalid output →
 * deterministic fallback module for THAT page only (counted, never silent).
 */
export async function gatewayReactPage(
  userId: string,
  siteId: string,
  bp: SiteBlueprint,
  spec: SiteSpec,
  slug: string,
  design: { css: string; js: string },
  repairIssues?: string[],
  jobId?: string,
  /** DESIGN POLISH round: slop-lint findings (bundle/sloplint.ts). */
  polishIssues?: string[]
): Promise<ReactPageResult> {
  const settings = await getSystemSettings();
  const page = bp.pages.find((p) => p.path === slug);
  if (!page) throw new Error("REACT_PAGE_NOT_IN_BLUEPRINT");
  const specPage = spec.pages.find((p) => p.slug === slug);
  if (isRealAiConfigured(settings)) {
    try {
      const pageResult = await realOutputOrThrow<{ tsx: string }>(
        "build",
        userId,
        siteId,
        {
          jsonMode: true,
          jobId,
          maxTokens: effectiveMaxTokens(settings!.aiMaxTokensPerJob, "spec"),
          messages: [
            { role: "system", content: REACT_PAGE_SYSTEM },
            {
              role: "user",
              content: reactPageUserPrompt({
                pageSlug: slug,
                pageTitle: page.title,
                seo: page.seo ?? null,
                nav: navLineOf(bp),
                brand: spec.brand,
                brief: bp.brief,
                locale: bp.locale,
                contentOutline: specPage ? { title: specPage.title, sections: specPage.sections } : { title: page.title },
                siblingPages: bp.pages.map((p) => p.path),
                cssSummary: `${design.css.length} bytes, defines the :root token variables and the sf-* structural classes`,
                widgetSlots: widgetSlotPromptSection(
                  bp.widgets.filter((w) => w.pagePath === slug),
                  bp.locale
                ),
                repairIssues: repairIssues?.length ? repairIssues : undefined,
                polishIssues: polishIssues?.length ? polishIssues : undefined,
                direction: bp.direction ?? null,
              }),
            },
          ],
        },
        (parsed) => {
          const tsx = validReactTsx((parsed as { tsx?: unknown })?.tsx);
          return tsx ? { tsx } : null;
        }
      );
      if (pageResult) return { slug, tsx: pageResult.tsx, fallback: false };
    } catch (e) {
      if (e instanceof QuotaExceededError) throw e;
      // Truthful transient error must reach the queue (see gatewayStaticDesign).
      if (e instanceof AiProviderFailedError) throw e;
      log.warn("ai-gateway", "react page call failed — deterministic page fallback", {
        siteId,
        pageSlug: slug,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  }
  return { slug, tsx: mockReactPage(bp, spec, slug), fallback: true };
}

/**
 * Full static-engine build: design once, then every blueprint page with
 * bounded parallelism. Mock input → the whole bundle is deterministic.
 */
export async function gatewayStaticBuild(
  userId: string,
  siteId: string,
  bp: SiteBlueprint,
  spec: SiteSpec,
  media: StaticMediaRef[]
): Promise<StaticBuildResult> {
  const startedAt = Date.now();
  const design = await gatewayStaticDesign(userId, siteId, bp, spec, media);

  const concurrency = Math.min(3, Math.max(1, bp.pages.length));
  let cursor = 0;
  const results = new Map<string, StaticPageResult>();

  const worker = async () => {
    while (cursor < bp.pages.length) {
      const index = cursor++;
      const slug = bp.pages[index].path;
      const res = await gatewayStaticPage(userId, siteId, bp, spec, slug, design, media);
      results.set(slug, res);
    }
  };
  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const pageHtml: Record<string, string> = {};
  let generated = 0;
  let fallbacks = 0;
  for (const pg of bp.pages) {
    const r = results.get(pg.path);
    if (!r) throw new Error("STATIC_PAGE_MISSING_RESULT");
    pageHtml[pg.path] = r.html;
    if (r.fallback) fallbacks += 1;
    else generated += 1;
  }
  // Design-only fallback (mock design but model pages) is still counted via
  // the design flag; the whole-mock path reports provider "mock".
  const wholeMock = design.fallback && generated === 0;
  return {
    css: design.css,
    js: design.js,
    pageHtml,
    home: bp.pages[0]?.path ?? "home",
    provider: wholeMock ? "mock" : design.provider,
    stats: {
      pages: bp.pages.length,
      generated,
      fallbacks,
      designFallback: design.fallback,
      durationMs: Date.now() - startedAt,
    },
  };
}

/** Convenience for the mock path: full deterministic bundle in one call. */
export function mockStaticBundle(bp: SiteBlueprint, spec: SiteSpec): StaticBuildResult {
  const m = generateStaticBundleMock(bp, spec);
  return {
    css: m.css,
    js: m.js,
    pageHtml: m.pageHtml,
    home: m.home,
    provider: "mock",
    stats: { pages: bp.pages.length, generated: bp.pages.length, fallbacks: 0, designFallback: true, durationMs: 0 },
  };
}
