// End-to-end HTTP smoke for the Phase 0 chunk (PG + versioning):
// register → wizard plan → wait → build → chat → apply → versions → restore.
// Run with the dev server up:  node scripts/e2e-smoke.mjs [baseUrl]
//
// Uses the deterministic mock generators (no real AI key needed).

import process from "node:process";

const BASE = process.argv[2] ?? "http://127.0.0.1:3000";
const stamp = Date.now();
const email = `e2e-${stamp}@siteforge.dev`;

let cookie = "";
let failed = 0;

function check(label, cond, detail) {
  console.log(`${cond ? "PASS" : "FAIL"} — ${label}${detail !== undefined ? ` (${detail})` : ""}`);
  if (!cond) failed += 1;
}

async function api(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie && setCookie.includes("sf_session=")) {
    cookie = setCookie.split(";")[0];
  }
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* empty body */
  }
  return { status: res.status, json };
}

async function waitJob(path, timeoutMs = 45000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const { json } = await api("GET", path);
    if (json?.job?.status === "DONE" || json?.job?.status === "FAILED") return json.job;
    await new Promise((r) => setTimeout(r, 700));
  }
  return { status: "TIMEOUT" };
}

async function main() {
  // 1) Register
  const reg = await api("POST", "/api/auth/register", { email, password: "Test1234!x", name: "E2E Smoker" });
  check("register works", reg.status === 200 || reg.status === 201, String(reg.status));

  // 2) Wizard: create site + enqueue PLAN
  const w = await api("POST", "/api/wizard/plan", {
    intake: {
      siteName: "E2E Smoke Site",
      businessType: "cafe",
      description: "Phase zero smoke test site",
      audience: "curious visitors",
      pages: ["home", "about", "contact"],
      contentLocales: ["en"],
      domainMode: "SUBDOMAIN",
      theme: "dark",
    },
  });
  check("wizard creates site + plan job", w.status === 200 && !!w.json?.siteId, JSON.stringify(w.json?.error ?? ""));
  const siteId = w.json.siteId;

  // 3) Wait for PLAN job
  const planJob = await waitJob(`/api/sites/${siteId}/plan-job`);
  check("plan job DONE", planJob.status === "DONE");

  // 4) Build
  const b = await api("POST", `/api/sites/${siteId}/build`);
  check("build enqueued", b.status === 200, JSON.stringify(b.json?.error ?? ""));
  const buildJob = await waitJob(`/api/sites/${siteId}/job`);
  check("build job DONE", buildJob.status === "DONE");

  // 5) Chat → pending ChangePlan
  const chat = await api("POST", `/api/sites/${siteId}/chat`, { message: "Change the hero title to Phase Zero Rocks" });
  check("chat creates plan", chat.status === 200 && !!chat.json?.plan?.id, JSON.stringify(chat.json?.error ?? ""));
  const planId = chat.json?.plan?.id;

  // 6) Apply
  const apply = await api("POST", `/api/sites/${siteId}/plans/${planId}/apply`);
  check("apply works with op report", apply.status === 200 && typeof apply.json?.opsApplied === "number" && Array.isArray(apply.json?.opsRejected),
    JSON.stringify(apply.json?.error ?? apply.json));

  // 7) Version ledger. Mock-mode build enrichment is a no-op, so the build
  // commit dedupes against the plan draft — no phantom REBUILD row.
  const versions = await api("GET", `/api/sites/${siteId}/versions`);
  const vs = versions.json?.versions ?? [];
  const sources = vs.map((v) => v.source).join(",");
  check("versions list CHAT_APPLY,BUILD (deduped build)", sources === "CHAT_APPLY,BUILD", sources);
  check("current = highest version", versions.json?.currentVersionNo === vs[0]?.versionNo);

  // 8) Restore to v1 (pre-chat state) — appends MANUAL v3.
  const restore = await api("POST", `/api/sites/${siteId}/versions/1/restore`);
  check("restore v1 appends MANUAL v3", restore.status === 200 && restore.json?.versionNo === 3 && restore.json?.restoredFrom === 1,
    JSON.stringify(restore.json?.error ?? ""));

  // 9) The chat edit (v2) is still recoverable — restoring it appends v4.
  const restore2 = await api("POST", `/api/sites/${siteId}/versions/2/restore`);
  check("chat edit recoverable → v4", restore2.status === 200 && restore2.json?.versionNo === 4,
    JSON.stringify(restore2.json?.error ?? ""));

  const after = await api("GET", `/api/sites/${siteId}/versions`);
  check("after restores: 4 versions, current v4", after.json?.currentVersionNo === 4 && (after.json?.versions?.length ?? 0) === 4,
    JSON.stringify((after.json?.versions ?? []).map((v) => v.versionNo + ":" + v.source)));

  // 9) Unauthenticated access to the ledger must be rejected
  const savedCookie = cookie;
  cookie = "";
  const anon = await api("GET", `/api/sites/${siteId}/versions`);
  check("anon versions list → 401", anon.status === 401, String(anon.status));
  cookie = savedCookie;

  // Cleanup: delete the smoke site (versions cascade)
  const del = await api("DELETE", `/api/sites/${siteId}`);
  check("site deleted", del.status === 200);

  console.log(failed === 0 ? "\nE2E smoke: all checks passed." : `\n${failed} check(s) FAILED`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
