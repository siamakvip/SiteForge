// End-to-end HTTP + ops smoke for Phase 3 (stability & scale, roadmap):
//   A. load scenario — 10 concurrent builds (10 users × 1 site), web stays
//      responsive (acceptance 2)
//   B. transactional enqueue — concurrent duplicate build is refused
//   C. orphan sweep — stale RUNNING jobs are retried or ORPHAN_SWEPT (acceptance 1)
//   D. gateway integration with a FAKE OpenAI server (acceptance 4):
//        valid JSON   → real output used (spec siteName proves it)
//        invalid JSON → AI_OUTPUT_INVALID, transparent failure, NO mock fallback
//        HTTP 500     → mock fallback (transport error)
//        slow server  → settings-level timeout → transport error → mock fallback
//   E. regression — after reset, plain mock flow still works
//
// Run with the app up (default inline worker, mock AI, seeded admin):
//   npx tsx scripts/e2e-phase3.mjs [baseUrl]     (npm run smoke:phase3)
// Needs the seeded admin (admin@siteforge.dev / Admin1234!) for the sweep +
// settings endpoints, and DB access for fabricating orphaned job rows.
// Free-plan users hold 1 site each — the load scenario spans 10 fresh users.
// Runs under tsx (not plain node) because the gateway scenario reuses the
// spec fixture + sanitizeSpec from the TS sources to build a valid payload.

import process from "node:process";
import "dotenv/config";
import http from "node:http";
import { readFileSync } from "node:fs";
import { SignJWT } from "jose";
import bcrypt from "bcryptjs";
import { sanitizeSpec } from "../src/modules/ai-gateway/spec";
import { rawSpecFixture } from "../tests/unit/fixtures";

const BASE = process.argv[2] ?? "http://127.0.0.1:3000";
const stamp = Date.now();
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@siteforge.dev";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "Admin1234!";

let failed = 0;

function check(label, cond, detail) {
  console.log(`${cond ? "PASS" : "FAIL"} — ${label}${detail !== undefined ? ` (${detail})` : ""}`);
  if (!cond) failed += 1;
}

/** Independent API context: its own session cookie (one user per context). */
function makeApi() {
  let cookie = "";
  return async function api(method, path, body, headers = {}) {
    const res = await fetch(BASE + path, {
      method,
      headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie && setCookie.includes("sf_session=")) cookie = setCookie.split(";")[0];
    const raw = await res.text();
    let json = null;
    try {
      json = JSON.parse(raw);
    } catch {
      /* non-JSON body (HTML pages) */
    }
    return { status: res.status, json, res, text: raw };
  };
}

const admin = makeApi(); // seeded admin (sweep + settings)
let pdb; // PrismaClient — created in main() after the DATABASE_URL guard

async function waitJob(apiFn, path, timeoutMs = 120_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const { json } = await apiFn("GET", path);
    if (json?.job?.status === "DONE" || json?.job?.status === "FAILED") return json.job;
    await new Promise((r) => setTimeout(r, 700));
  }
  return { status: "TIMEOUT" };
}

// Minimal .env loader + the same foreign-URL guard lib/db.ts applies, so the
// PrismaClient below talks to the right database.
function ensureDatabaseUrl() {
  try {
    const text = readFileSync(new URL("../.env", import.meta.url), "utf8");
    for (const m of text.matchAll(/^[ \t]*(?:export[ \t]+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/gm)) {
      let value = m[2].trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
      if (process.env[m[1]] === undefined) process.env[m[1]] = value.replace(/\r$/, "");
    }
  } catch {
    /* no .env */
  }
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith("file:")) {
    process.env.DATABASE_URL = "postgresql://siteforge@127.0.0.1:5433/siteforge";
  }
}

/** Register a fresh user + create one site with a DONE mock plan.
 *  The 10 load-test users are seeded DIRECTLY in the DB and get a signed
 *  session cookie (same HS256 contract as lib/auth.createSession) — the
 *  register/login endpoints are IP-rate-limited in production and a 10-user
 *  loop is not what they are meant to throttle. */
/** Seed a fresh user directly in the DB + hand out a signed session cookie
 *  (same HS256 contract as lib/auth.createSession). The register endpoint is
 *  IP-rate-limited in production (5/10min) and the suite needs ~15 users. */
async function seedUserContext(name) {
  const email = `e2e3-${stamp}-${name}@siteforge.dev`;
  const u = await pdb.user.create({
    data: { email, passwordHash: bcrypt.hashSync("Test1234!x", 10), name: `E2E3 ${name}`, role: "USER" },
  });
  const free = await pdb.plan.findUnique({ where: { slug: "free" } });
  if (free) {
    await pdb.subscription.create({
      data: { userId: u.id, planId: free.id, status: "ACTIVE", currentPeriodEnd: new Date(Date.now() + 30 * 86_400_000) },
    });
  }
  const secret = new TextEncoder().encode(process.env.AUTH_SECRET);
  const token = await new SignJWT({ email: u.email, role: "USER", name: u.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(u.id)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
  const apiFn = async (method, path, body, headers = {}) => {
    const res = await fetch(BASE + path, {
      method,
      headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), Cookie: `sf_session=${token}`, ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const raw = await res.text();
    let json = null;
    try {
      json = JSON.parse(raw);
    } catch {
      /* non-JSON body (HTML pages) */
    }
    return { status: res.status, json, res, text: raw };
  };
  return apiFn;
}

async function newUserWithSite(n, businessType = "cafe") {
  const apiFn = await seedUserContext(`user${n}`);
  const w = await apiFn("POST", "/api/wizard/plan", {
    intake: {
      siteName: `Load Test ${n} — ${businessType}`,
      businessType,
      description: `Phase 3 e2e load site ${n}`,
      audience: "visitors",
      pages: ["home", "about", "contact"],
      contentLocales: ["en"],
      domainMode: "SUBDOMAIN",
      theme: "light",
    },
  });
  if (w.status !== 200 || !w.json?.siteId) throw new Error(`wizard failed: ${JSON.stringify(w.json?.error ?? w.status)}`);
  const siteId = w.json.siteId;
  const plan = await waitJob(apiFn, `/api/sites/${siteId}/plan-job`);
  if (plan.status !== "DONE") throw new Error(`plan not DONE: ${plan.status} ${JSON.stringify(plan.resultJson ?? "")}`);
  return { apiFn, siteId, siteName: `Load Test ${n} — ${businessType}` };
}

async function createSiteWithSpec(apiFn, name, businessType) {
  const w = await apiFn("POST", "/api/wizard/plan", {
    intake: {
      siteName: name,
      businessType,
      description: `${name} — phase 3 e2e`,
      audience: "visitors",
      pages: ["home", "about", "contact"],
      contentLocales: ["en"],
      domainMode: "SUBDOMAIN",
      theme: "light",
    },
  });
  if (w.status !== 200 || !w.json?.siteId) throw new Error(`wizard failed: ${JSON.stringify(w.json?.error ?? w.status)}`);
  const siteId = w.json.siteId;
  const plan = await waitJob(apiFn, `/api/sites/${siteId}/plan-job`);
  if (plan.status !== "DONE") throw new Error(`plan not DONE: ${plan.status} ${JSON.stringify(plan.resultJson ?? "")}`);
  return siteId;
}

// ---------- fake OpenAI server ----------
function fakeOpenAiServer(handler) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let raw = "";
      req.on("data", (c) => (raw += c));
      req.on("end", () => void handler(req, res, raw));
    });
    srv.listen(0, "127.0.0.1", () => resolve({ server: srv, port: srv.address().port }));
  });
}

function envelope(content) {
  return JSON.stringify({
    choices: [{ message: { content }, index: 0 }],
    usage: { prompt_tokens: 42, completion_tokens: 42 },
  });
}

async function main() {
  ensureDatabaseUrl();
  const { PrismaClient } = await import("../src/generated/prisma/client");
  const { PrismaPg } = await import("@prisma/adapter-pg");
  pdb = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

  try {
    const adminLogin = await admin("POST", "/api/auth/login", { email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    check("admin login works", adminLogin.status === 200, String(adminLogin.status));

    // Deterministic baseline (self-healing): a PREVIOUSLY CRASHED run can leave
    // fake-server AI settings behind — reset to canonical mock before anything
    // else, otherwise transport/invalid-output scenarios leak into the load test.
    const baseline = await admin("PUT", "/api/admin/settings", {
      aiBaseUrl: null, aiApiKey: null, aiModel: null, aiMaxTokensPerJob: 200000, aiTimeoutMs: 120000,
      umamiUrl: null, umamiSiteId: null, mockPayment: true, aiMockDisabled: false,
      imageProvider: "local", imageModel: null, maxImagesPerBuild: 24,
    });
    check("settings reset to mock baseline", baseline.status === 200, String(baseline.status));

    // ================= A. load: 10 concurrent builds (10 users), web responsive =================
    console.log("\n== load scenario (10 concurrent builds across 10 users) ==");
    const loadStart = Date.now();
    const tenants = await Promise.all(Array.from({ length: 10 }, (_, i) => newUserWithSite(i + 1)));
    console.log(`   setup (10 users + 10 mock plans): ${Date.now() - loadStart} ms`);

    let maxMeLatency = 0;
    let meProbeActive = true;
    const probeApi = tenants[0].apiFn;
    const prober = (async () => {
      while (meProbeActive) {
        const t0 = Date.now();
        try {
          const me = await probeApi("GET", "/api/auth/me");
          if (me.status !== 200) throw new Error(String(me.status));
        } catch {
          maxMeLatency = Number.POSITIVE_INFINITY; // any probe error fails the check
        }
        maxMeLatency = Math.max(maxMeLatency, Date.now() - t0);
        await new Promise((r) => setTimeout(r, 300));
      }
    })();

    const stormStart = Date.now();
    const buildResponses = await Promise.all(tenants.map((t) => t.apiFn("POST", `/api/sites/${t.siteId}/build`)));
    const allAccepted = buildResponses.every((r) => r.status === 200);
    check("load: all 10 build enqueues accepted", allAccepted, buildResponses.map((r) => r.status).join(","));

    const results = await Promise.all(tenants.map((t) => waitJob(t.apiFn, `/api/sites/${t.siteId}/job`, 120_000)));
    meProbeActive = false;
    await prober;
    const stormMs = Date.now() - stormStart;
    const doneCount = results.filter((j) => j.status === "DONE").length;
    check("load: 10/10 builds DONE within 120s", doneCount === 10, `done=${doneCount} wall=${stormMs}ms`);
    check("load: no web request timed out (auth/me max latency < 2s)", Number.isFinite(maxMeLatency) && maxMeLatency < 2000,
      `max=${Number.isFinite(maxMeLatency) ? maxMeLatency + "ms" : "ERROR"}`);
    console.log(`   wall time for 10 concurrent builds: ${stormMs} ms (inline worker, concurrency=${process.env.JOB_CONCURRENCY ?? 2})`);

    // ================= B. transactional enqueue guard =================
    console.log("\n== duplicate enqueue guard ==");
    const guard = tenants[0];
    const [first, second] = await Promise.all([
      guard.apiFn("POST", `/api/sites/${guard.siteId}/build`),
      guard.apiFn("POST", `/api/sites/${guard.siteId}/build`),
    ]);
    const statuses = [first.status, second.status];
    const codes = [first.json?.error, second.json?.error];
    check("duplicate build refused while one is queued/running",
      statuses.filter((s) => s === 200).length === 1 && statuses.filter((s) => s === 409).length === 1,
      `statuses=${statuses} codes=${codes.join(",")}`);
    check("guard error code is BUILD_IN_PROGRESS", codes.some((c) => c === "BUILD_IN_PROGRESS"), codes.join(","));
    await waitJob(guard.apiFn, `/api/sites/${guard.siteId}/job`);

    // ================= C. orphan sweep (acceptance 1) =================
    console.log("\n== orphan sweep ==");
    const phases = [
      { key: "analyze", label: "Understanding requirements", status: "RUNNING" },
      { key: "schema", label: "Generating site schema", status: "PENDING" },
      { key: "content", label: "Writing content", status: "PENDING" },
      { key: "images", label: "Generating images", status: "PENDING" },
      { key: "assemble", label: "Assembling pages", status: "PENDING" },
    ];
    const stale = new Date(Date.now() - 10 * 60 * 1000);
    const orphanRetry = await pdb.buildJob.create({
      data: {
        siteId: tenants[1].siteId, type: "BUILD", status: "RUNNING",
        attempts: 1, maxAttempts: 2,
        lockedAt: stale, lockedBy: "ghost-worker", heartbeatAt: stale,
        phasesJson: phases, logJson: [],
      },
    });
    const orphanDead = await pdb.buildJob.create({
      data: {
        siteId: tenants[2].siteId, type: "BUILD", status: "RUNNING",
        attempts: 2, maxAttempts: 2,
        lockedAt: stale, lockedBy: "ghost-worker", heartbeatAt: stale,
        phasesJson: phases, logJson: [],
      },
    });

    const sweepRes = await admin("POST", "/api/admin/jobs/sweep");
    check("admin sweep endpoint works", sweepRes.status === 200, JSON.stringify(sweepRes.json?.error ?? ""));
    check("sweep requeued the retryable orphan", (sweepRes.json?.sweep?.retried ?? 0) >= 1,
      JSON.stringify(sweepRes.json?.sweep ?? {}));
    check("sweep failed the exhausted orphan", (sweepRes.json?.sweep?.failed ?? 0) >= 1,
      JSON.stringify(sweepRes.json?.sweep ?? {}));

    const deadJob = await pdb.buildJob.findUnique({ where: { id: orphanDead.id } });
    check("exhausted orphan marked FAILED with ORPHAN_SWEPT", deadJob?.status === "FAILED" && deadJob?.resultJson?.error === "ORPHAN_SWEPT",
      `${deadJob?.status}/${deadJob?.resultJson?.error}`);

    const retriedJob = await waitJob(tenants[1].apiFn, `/api/sites/${tenants[1].siteId}/job`, 90_000);
    check("requeued orphan completed on retry", retriedJob.status === "DONE", retriedJob.status);

    // ================= D. gateway integration with fake OpenAI =================
    console.log("\n== gateway integration (fake OpenAI server) ==");
    const saved = await admin("GET", "/api/admin/settings");
    const originalSettings = saved.json?.settings ?? {};
    async function putSettings(patch) {
      return admin("PUT", "/api/admin/settings", { ...originalSettings, ...patch });
    }

    // A valid spec payload for the fake server (fixture + sanitizeSpec — the
    // exact contract the gateway's plan path enforces).
    const fixture = sanitizeSpec(rawSpecFixture()) ?? rawSpecFixture();
    const fakeTagline = `REAL-API-TAGLINE-${stamp}`;
    const fakeSpec = { ...fixture, siteName: "FAKE-API-SITE", brand: { ...fixture.brand, tagline: fakeTagline } };
    check("built valid fake spec payload", Array.isArray(fakeSpec.pages) && fakeSpec.pages.length > 0,
      `pages=${fakeSpec.pages.length}`);

    // D1: valid JSON → REAL output used (siteName proves it)
    const good = await fakeOpenAiServer((req, res) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(envelope(JSON.stringify(fakeSpec)));
    });
    await putSettings({ aiBaseUrl: `http://127.0.0.1:${good.port}`, aiApiKey: "test-key", aiModel: "fake-test", aiTimeoutMs: 2000 });
    const gwApi = await seedUserContext(`gwreal`);
    const gwReal = await createSiteWithSpec(gwApi, `GW Real ${stamp}`, "dentist");
    // The spec travels through the plan dashboard page (the API omits specJson).
    const realPage = await gwApi("GET", `/dashboard/sites/${gwReal}/plan`);
    const realHtml = realPage.text ?? "";
    check("gateway: valid JSON → real API output used (not mock)", realHtml.includes(fakeTagline),
      `tagline ${realHtml.includes(fakeTagline) ? "found" : "missing"} on plan page`);
    good.server.close();

    // D2: invalid JSON → AI_OUTPUT_INVALID, transparent failure, no mock
    const bad = await fakeOpenAiServer((req, res) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(envelope("this is not json at all"));
    });
    await putSettings({ aiBaseUrl: `http://127.0.0.1:${bad.port}`, aiApiKey: "test-key", aiModel: "fake-test" });
    const gwInvalidApi = await seedUserContext(`gwinvalid`);
    const gwInvalid = await createSiteExpectFailure(gwInvalidApi, `GW Invalid ${stamp}`, "gym");
    check("gateway: invalid JSON → job FAILED with AI_OUTPUT_INVALID",
      gwInvalid.status === "FAILED" && gwInvalid.result?.error === "AI_OUTPUT_INVALID",
      `${gwInvalid.status}/${gwInvalid.result?.error}`);
    bad.server.close();

    // D3: transport failure (HTTP 500) → mock fallback
    const down = await fakeOpenAiServer((req, res) => {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "kaboom" }));
    });
    await putSettings({ aiBaseUrl: `http://127.0.0.1:${down.port}`, aiApiKey: "test-key", aiModel: "fake-test" });
    const gwFallbackApi = await seedUserContext(`gwfallback`);
    const gwFallback = await createSiteWithSpec(gwFallbackApi, `GW Fallback ${stamp}`, "barber");
    const fallbackPage = await gwFallbackApi("GET", `/dashboard/sites/${gwFallback}/plan`);
    const fallbackHtml = fallbackPage.text ?? "";
    check("gateway: HTTP 500 → mock fallback, job DONE with MOCK output", !fallbackHtml.includes(fakeTagline),
      `fake tagline absent=${!fallbackHtml.includes(fakeTagline)}`);
    down.server.close();

    // D4: slow endpoint → settings-level timeout → transport failure → mock
    const slow = await fakeOpenAiServer((req, res) => {
      setTimeout(() => {
        try {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(envelope(JSON.stringify(fakeSpec)));
        } catch { /* client already gone */ }
      }, 6000);
    });
    await putSettings({ aiBaseUrl: `http://127.0.0.1:${slow.port}`, aiApiKey: "test-key", aiModel: "fake-test", aiTimeoutMs: 2000 });
    const gwTimeoutApi = await seedUserContext(`gwtimeout`);
    const gwTimeout = await createSiteWithSpec(gwTimeoutApi, `GW Timeout ${stamp}`, "florist");
    const timeoutPage = await gwTimeoutApi("GET", `/dashboard/sites/${gwTimeout}/plan`);
    const timeoutHtml = timeoutPage.text ?? "";
    check("gateway: slow endpoint → timeout honored (mock fallback, DONE)", !timeoutHtml.includes(fakeTagline),
      `fake tagline absent=${!timeoutHtml.includes(fakeTagline)}`);
    slow.server.close();

    // Reset settings → pre-test state (mock-only unless the deployment had real AI)
    const reset = await putSettings({
      aiBaseUrl: originalSettings.aiBaseUrl ?? null,
      aiApiKey: originalSettings.aiApiKey ?? null,
      aiModel: originalSettings.aiModel ?? null,
      aiTimeoutMs: originalSettings.aiTimeoutMs ?? 120000,
    });
    check("settings reset to pre-test state", reset.status === 200, String(reset.status));

    // ================= E. regression: mock flow still green =================
    console.log("\n== regression after reset ==");
    const regApi = await seedUserContext(`regression`);
    const regSite = await createSiteWithSpec(regApi, `Regression ${stamp}`, "restaurant");
    const regSiteInfo = await regApi("GET", `/api/sites/${regSite}`);
    check("regression: mock plan flow still works", regSiteInfo.json?.site?.status === "PLANNING",
      String(regSiteInfo.json?.site?.status));

    console.log(`\nphase 3 e2e finished — ${failed} failure(s)`);
    process.exitCode = failed > 0 ? 1 : 0;
  } finally {
    if (pdb) await pdb.$disconnect().catch(() => undefined);
  }
}

/** Wizard plan where the job is expected to FAIL (returns the failed job). */
async function createSiteExpectFailure(apiFn, name, businessType) {
  const w = await apiFn("POST", "/api/wizard/plan", {
    intake: {
      siteName: name,
      businessType,
      description: `${name} — phase 3 e2e`,
      audience: "visitors",
      pages: ["home"],
      contentLocales: ["en"],
      domainMode: "SUBDOMAIN",
      theme: "light",
    },
  });
  if (w.status !== 200 || !w.json?.siteId) throw new Error(`wizard failed: ${JSON.stringify(w.json?.error ?? w.status)}`);
  return waitJob(apiFn, `/api/sites/${w.json.siteId}/plan-job`);
}

main().catch((e) => {
  console.error("e2e-phase3 fatal:", e);
  process.exit(1);
});
