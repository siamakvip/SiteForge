/* eslint-disable no-console */
// Reproduction of production incident 2026-12-25 #2 (burya.ir):
// the PLAN call succeeded (real model, kimi-k3), but the BUILD's design call
// was aborted by the flat 120 s timeout — and the abort was then reported as
// "AI_MOCK_DISABLED: no real AI provider is configured", which is factually
// wrong (a provider IS configured — the plan call just used it) and was
// classified non-transient, so the build died with no retry.
//
// Root causes fixed:
//   1. gatewayStaticDesign swallowed AiProviderFailedError (only
//      QuotaExceededError was rethrown), so the forced-mock path threw
//      MockDisabledError instead of the truthful transient error.
//      Same fix applied to gatewayStaticPage + gatewayReactPage.
//   2. The flat 120 s default timeout is purpose-aware now: generation-scale
//      purposes (plan/build) get 300 s unless the admin set an explicit
//      non-legacy value; the legacy stored 120000 is treated as "unset".
//   3. A fetch abort (our own timeout) is wrapped as
//      "AI API call timed out after Ns…" instead of the cryptic
//      "This operation was aborted".
//
// Expected behavior after the fix:
//   a. kill-switch OFF + provider 503 → deterministic design fallback
//      (pre-existing contract preserved).
//   b. kill-switch ON + provider 503 → gatewayStaticDesign THROWS
//      AiProviderFailedError (truthful + transient; queue retries). Before
//      the fix it silently produced a mock design and then died with the
//      misleading AI_MOCK_DISABLED.
//   c. explicit short aiTimeoutMs + slow provider → AiProviderFailedError
//      whose cause says "AI API call timed out after Ns" (not "aborted").
//
//   npx tsx scripts/smoke-static-design-provider-fail.ts
//
// Runs against the dev PostgreSQL instance + a local stub provider, and
// cleans up after itself.

import http from "node:http";
import { db } from "../src/lib/db";
import { gatewayStaticDesign } from "../src/modules/ai-gateway";
import { AiProviderFailedError } from "../src/modules/ai-gateway/errors";
import { isTransientJobError } from "../src/modules/jobs/policy";
import { generateSiteSpec } from "../src/modules/ai-gateway/mock/generate-site-spec";
import { deriveBlueprint, defaultWidgets } from "../src/modules/ai-gateway/blueprint";
import type { Intake } from "../src/modules/ai-gateway/mock/generate-site-spec";

const PORT = 5453;

// Stub provider mode: "503" fails fast (the incident), "slow" answers after a
// delay (timeout testing).
let mode: "503" | "slow" = "503";

let failed = 0;
function check(label: string, cond: boolean, detail?: string) {
  console.log(`${cond ? "PASS" : "FAIL"} — ${label}${detail ? ` (${detail})` : ""}`);
  if (!cond) failed += 1;
}

async function main() {
  const server = http.createServer((req, res) => {
    if (req.method === "GET" && req.url?.endsWith("/models")) {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ data: [{ id: "stub-model" }] }));
      return;
    }
    if (mode === "slow") {
      setTimeout(() => {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
          choices: [{ message: { content: JSON.stringify({ css: ".sf-hero{padding:2rem}" }), finish_reason: "stop" } }],
          usage: { prompt_tokens: 10, completion_tokens: 5 },
        }));
      }, 2500);
      return;
    }
    res.writeHead(503, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { message: "upstream overloaded", code: 503 } }));
  });
  await new Promise<void>((resolve) => server.listen(PORT, "127.0.0.1", resolve));

  const stamp = Date.now();
  const user = await db.user.create({
    data: { email: `design-fail-smoke-${stamp}@siteforge.dev`, passwordHash: "x", name: "Design Fail Smoke" },
  });
  // A real Site row: the AiCall ledger has an FK to Site, and the design
  // helper writes a ledger row even on the mock-fallback path.
  const site = await db.site.create({
    data: { ownerId: user.id, name: "Design Fail Smoke Site", slug: `design-fail-smoke-${stamp}` },
  });

  const intake = {
    siteName: "Design Fail Smoke Site",
    businessType: "clinic",
    description: "A small clinic site used by the static-design provider-fail smoke.",
    audience: "patients",
    pages: ["home", "about"],
    contentLocales: ["en"],
    domainMode: "SUBDOMAIN",
  } satisfies Intake;
  const spec = generateSiteSpec(intake, undefined);
  const bp = deriveBlueprint(spec, { engine: "static", widgets: defaultWidgets(spec) });

  const settingsBefore = await db.setting.findUnique({ where: { id: "system" } });
  try {
    await db.setting.upsert({
      where: { id: "system" },
      update: { aiBaseUrl: `http://127.0.0.1:${PORT}/v1`, aiApiKey: "stub-key", aiModel: "stub-model", aiMockDisabled: false },
      create: { id: "system", aiBaseUrl: `http://127.0.0.1:${PORT}/v1`, aiApiKey: "stub-key", aiModel: "stub-model", aiMockDisabled: false },
    });

    // --- a) kill-switch OFF: transport failure → deterministic design fallback
    const design = await gatewayStaticDesign(user.id, site.id, bp, spec, [], undefined);
    check("kill-switch OFF: deterministic design fallback (contract preserved)", design.provider === "mock" && design.fallback === true);

    // Failed real calls are never ledgered as paid usage.
    const realRows = await db.aiCall.count({ where: { userId: user.id, provider: { not: "mock" } } });
    check("failed real call is not ledgered as paid usage", realRows === 0, `realRows=${realRows}`);

    // --- b) kill-switch ON: the truthful transient error must ESCAPE the
    // design helper (the incident: it was swallowed → mock path → misleading
    // AI_MOCK_DISABLED, non-transient, no retry).
    await db.setting.update({ where: { id: "system" }, data: { aiMockDisabled: true } });

    let threw: unknown = null;
    try {
      await gatewayStaticDesign(user.id, site.id, bp, spec, [], undefined);
    } catch (e) {
      threw = e;
    }
    check("kill-switch ON: gatewayStaticDesign throws AiProviderFailedError (not swallowed)", threw instanceof AiProviderFailedError,
      threw instanceof Error ? `${threw.name}: ${threw.message.slice(0, 80)}` : String(threw));
    check("error code is AI_PROVIDER_FAILED", threw instanceof AiProviderFailedError && threw.code === "AI_PROVIDER_FAILED");
    const msg = threw instanceof Error ? threw.message : "";
    check("message carries the provider failure (503)", msg.includes("503"), msg.slice(0, 60));
    check("message does NOT claim 'no real AI provider is configured'", !msg.includes("no real AI provider is configured"));
    check("job policy classifies it TRANSIENT (queue will retry)", isTransientJobError(threw) === true);

    // --- c) explicit short timeout + slow provider → explicit timeout wording
    await db.setting.update({ where: { id: "system" }, data: { aiTimeoutMs: 800 } });
    mode = "slow";
    let timedOut: unknown = null;
    try {
      await gatewayStaticDesign(user.id, site.id, bp, spec, [], undefined);
    } catch (e) {
      timedOut = e;
    }
    const tmsg = timedOut instanceof Error ? timedOut.message : "";
    check("slow provider + explicit short timeout → AiProviderFailedError", timedOut instanceof AiProviderFailedError,
      timedOut instanceof Error ? `${timedOut.name}: ${tmsg.slice(0, 80)}` : String(timedOut));
    check("cause says 'AI API call timed out after 1s' (not 'This operation was aborted')", tmsg.includes("timed out after 1s"), tmsg.slice(0, 90));
    check("timeout failure is transient too", isTransientJobError(timedOut) === true);
  } finally {
    mode = "503";
    server.close();
    await db.aiCall.deleteMany({ where: { userId: user.id } });
    await db.site.delete({ where: { id: site.id } }).catch(() => undefined);
    await db.user.delete({ where: { id: user.id } }).catch(() => undefined);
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
  console.log("\nStatic-design provider-fail smoke: all checks passed.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
