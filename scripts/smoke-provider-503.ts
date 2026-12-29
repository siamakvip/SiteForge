/* eslint-disable no-console */
// Reproduction of production incident 2026-12-25 (burya.ir):
// the configured provider answered GET /models with 200 — so the admin
// Health page showed "AI API ok" — while POST /chat/completions failed with
// HTTP 503 on every plan. Expected behavior after the fix:
//
//   1. kill-switch OFF (old contract preserved): real call fails → silent
//      mock fallback, ledger row provider="mock" (sample banner provenance).
//      The AiApiError message now carries the provider's own body hint.
//   2. kill-switch ON: NO misleading "no real AI provider is configured" —
//      instead AiProviderFailedError (AI_PROVIDER_FAILED) whose message
//      contains the provider's error, and the job policy classifies it as
//      TRANSIENT so the queue retries with backoff.
//
//   npx tsx scripts/smoke-provider-503.ts
//
// Runs against the dev PostgreSQL instance + a local stub provider, and
// cleans up after itself.

import http from "node:http";
import { db } from "../src/lib/db";
import { gatewayPlan, AiProviderFailedError } from "../src/modules/ai-gateway";
import { AiApiError, MockDisabledError } from "../src/modules/ai-gateway/errors";
import { isTransientJobError } from "../src/modules/jobs/policy";
import type { Intake } from "../src/modules/ai-gateway/mock/generate-site-spec";

const PORT = 5452;
const COMPLETIONS_BODY = JSON.stringify({
  error: { message: "No providers are available for this model (upstream overloaded)", code: 503 },
});

let failed = 0;
function check(label: string, cond: boolean, detail?: string) {
  console.log(`${cond ? "PASS" : "FAIL"} — ${label}${detail ? ` (${detail})` : ""}`);
  if (!cond) failed += 1;
}

async function main() {
  // --- stub provider: /models OK, /chat/completions 503 (the incident) ---
  const server = http.createServer((req, res) => {
    if (req.method === "GET" && req.url?.endsWith("/models")) {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ data: [{ id: "stub-model" }] }));
      return;
    }
    res.writeHead(503, { "Content-Type": "application/json" });
    res.end(COMPLETIONS_BODY);
  });
  await new Promise<void>((resolve) => server.listen(PORT, "127.0.0.1", resolve));

  const stamp = Date.now();
  const user = await db.user.create({
    data: { email: `p503-smoke-${stamp}@siteforge.dev`, passwordHash: "x", name: "P503 Smoke" },
  });

  const intake = {
    siteName: "P503 Smoke Site",
    businessType: "clinic",
    description: "A small clinic site used by the provider-503 smoke.",
    audience: "patients",
    pages: ["home", "about", "contact"],
    contentLocales: ["en"],
    domainMode: "SUBDOMAIN",
  } satisfies Intake;

  const settingsBefore = await db.setting.findUnique({ where: { id: "system" } });
  try {
    await db.setting.upsert({
      where: { id: "system" },
      update: { aiBaseUrl: `http://127.0.0.1:${PORT}/v1`, aiApiKey: "stub-key", aiModel: "stub-model", aiMockDisabled: false },
      create: { id: "system", aiBaseUrl: `http://127.0.0.1:${PORT}/v1`, aiApiKey: "stub-key", aiModel: "stub-model", aiMockDisabled: false },
    });

    // --- 1) kill-switch OFF: transport failure → mock fallback (contract) ---
    const plan = await gatewayPlan(user.id, undefined, intake, undefined, null);
    check("kill-switch OFF: gatewayPlan falls back to the mock generator", Boolean(plan?.spec?.pages?.length));

    // The failed real call must NOT be ledgered as a paid real call; the
    // fallback mock row is recorded with provider="mock".
    const mockRows = await db.aiCall.count({ where: { userId: user.id, provider: "mock" } });
    const realRows = await db.aiCall.count({ where: { userId: user.id, provider: { not: "mock" } } });
    check("failed real call is not ledgered as paid usage", realRows === 0, `realRows=${realRows}`);
    check("mock fallback recorded in the ledger (provider=mock)", mockRows === 1, `mockRows=${mockRows}`);

    // --- 2) kill-switch ON: accurate AI_PROVIDER_FAILED, transient ---
    await db.setting.update({ where: { id: "system" }, data: { aiMockDisabled: true } });

    let threw: unknown = null;
    try {
      await gatewayPlan(user.id, undefined, intake, undefined, null);
    } catch (e) {
      threw = e;
    }
    check("kill-switch ON: throws AiProviderFailedError (not MockDisabledError)", threw instanceof AiProviderFailedError,
      threw instanceof Error ? `${threw.name}: ${threw.message.slice(0, 90)}` : String(threw));
    check("error code is AI_PROVIDER_FAILED", threw instanceof AiProviderFailedError && threw.code === "AI_PROVIDER_FAILED");
    const msg = threw instanceof Error ? threw.message : "";
    check("message contains the provider HTTP status (503)", msg.includes("503"), msg.slice(0, 60));
    check("message carries the provider's own error body hint", msg.toLowerCase().includes("no providers are available"));
    check("message does NOT claim 'no real AI provider is configured'", !msg.includes("no real AI provider is configured"));
    check("job policy classifies it TRANSIENT (queue will retry)", isTransientJobError(threw) === true);
    check("plain AiApiError stays transient too", isTransientJobError(new AiApiError("AI API responded 503 — hint", 503)) === true);
    check("MockDisabledError stays deterministic (no retry)", isTransientJobError(new MockDisabledError()) === false);
  } finally {
    server.close();
    await db.aiCall.deleteMany({ where: { userId: user.id } });
    await db.user.delete({ where: { id: user.id } }).catch(() => undefined);
    // Restore the prior system settings row.
    if (settingsBefore) {
      await db.setting.update({ where: { id: "system" }, data: { ...settingsBefore } }).catch(() => undefined);
    } else {
      await db.setting.delete({ where: { id: "system" } }).catch(() => undefined);
    }
  }

  if (failed > 0) {
    console.log(`\n${failed} check(s) FAILED`);
    process.exit(1);
  }
  console.log("\nProvider-503 incident smoke: all checks passed.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
