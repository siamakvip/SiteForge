import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { getSystemSettings } from "@/modules/ai-gateway/config";
import { ok, bad, errorResponse } from "@/lib/api";
import { log } from "@/lib/logger";

// POST /api/admin/settings/test-ai — live diagnostic probe of the configured
// AI provider (production incident 2026-12-25: the provider answered GET
// /models with 200 — so the admin Health page showed "AI API ok" — while POST
// /chat/completions failed with HTTP 503 on every plan; nothing in the UI
// revealed the provider's own error body).
//
// The probe runs BOTH requests and returns their raw results:
//   1. GET  {baseUrl}/models          — what the Health page already checks
//   2. POST {baseUrl}/chat/completions — what planning/building actually use
//      (a minimal 8-token completion; costs a fraction of a cent)
//
// This endpoint NEVER returns the API key. The provider's response body head
// is included verbatim (that is the whole point — it carries the provider's
// own error message, e.g. "no providers available for this model"). The probe
// bypasses chat() on purpose: it must work even when the kill-switch is on,
// and it must never write to the user-facing AiCall ledger or consume quota.

export async function POST(_req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  let settings: Awaited<ReturnType<typeof getSystemSettings>>;
  try {
    settings = await getSystemSettings();
  } catch (e) {
    return errorResponse(e);
  }

  const base = settings?.aiBaseUrl?.replace(/\/$/, "") ?? "";
  if (!base || !settings?.aiApiKey || !settings?.aiModel) {
    return bad("AI provider is not fully configured (base URL, API key and model are all required).", 400, "AI_NOT_CONFIGURED");
  }

  const host = new URL(base).host;
  const apiKey = settings.aiApiKey;

  // --- 1. GET /models (the Health-page probe) ---
  const modelsProbe = await probe(async () => {
    const res = await fetch(`${base}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(15_000),
    });
    let bodyHead = "";
    try {
      bodyHead = (await res.text()).slice(0, 400).replace(/\s+/g, " ").trim();
    } catch {
      bodyHead = "";
    }
    return { httpStatus: res.status, bodyHead };
  });

  // --- 2. POST /chat/completions (the call every plan/build actually makes) ---
  const chatProbe = await probe(async () => {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: settings.aiModel,
        messages: [{ role: "user", content: "Reply with the single word OK." }],
        max_tokens: 8,
        temperature: 0,
      }),
      signal: AbortSignal.timeout(30_000),
    });
    let bodyHead = "";
    try {
      bodyHead = (await res.text()).slice(0, 400).replace(/\s+/g, " ").trim();
    } catch {
      bodyHead = "";
    }
    return { httpStatus: res.status, bodyHead };
  });

  // --- 3. POST /chat/completions with the SUPPORT model — the exact shape
  // the AI support chat sends (JSON response_format included). Incident
  // 2026-12-28: a relay that does not serve supportModel failed every support
  // message while BOTH probes above passed, because they only exercise
  // aiModel. This probe surfaces the provider's own error for that model.
  let supportProbe: ProbeResult | null = null;
  if (settings.supportModel) {
    supportProbe = await probe(async () => {
      const res = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: settings.supportModel,
          messages: [{ role: "user", content: 'Reply with the JSON object {"ok": true}.' }],
          max_tokens: 16,
          temperature: 0,
          response_format: { type: "json_object" },
        }),
        signal: AbortSignal.timeout(30_000),
      });
      let bodyHead = "";
      try {
        bodyHead = (await res.text()).slice(0, 400).replace(/\s+/g, " ").trim();
      } catch {
        bodyHead = "";
      }
      return { httpStatus: res.status, bodyHead };
    });
  }

  log.info("admin/test-ai", "AI provider probe", {
    baseUrl: base,
    model: settings.aiModel,
    models: modelsProbe,
    chat: chatProbe,
    supportModel: settings.supportModel,
    support: supportProbe,
  });

  return ok({
    baseUrl: base,
    host,
    model: settings.aiModel,
    models: modelsProbe,
    chat: chatProbe,
    supportModel: settings.supportModel,
    support: supportProbe,
  });
}

type ProbeResult = { ok: boolean; httpStatus?: number; latencyMs?: number; bodyHead?: string; error?: string };

async function probe(run: () => Promise<{ httpStatus: number; bodyHead: string }>): Promise<ProbeResult> {
  const startedAt = Date.now();
  try {
    const { httpStatus, bodyHead } = await run();
    return {
      ok: httpStatus >= 200 && httpStatus < 300,
      httpStatus,
      latencyMs: Date.now() - startedAt,
      bodyHead,
    };
  } catch (e) {
    // Network-level failure (DNS, refused, timeout/abort) — no HTTP response.
    return {
      ok: false,
      latencyMs: Date.now() - startedAt,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}
