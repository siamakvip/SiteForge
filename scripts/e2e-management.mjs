// End-to-end HTTP + DB acceptance for the MANAGEMENT ESSENTIALS increment:
//   A. soft delete by OWNER — site hidden, preview 404s, plan-limit freed
//   B. soft delete by ADMIN — owner loses access, admin RESTORE brings it
//      back (READY, unpublished, deletedAt cleared)
//   C. guard rails — no build on a deleted site, no publish on a deleted
//      site, queued jobs cancelled at delete time
//   D. per-user limits — admin overrides free-sites count + AI token credit;
//      effective values surface in the admin detail; clearing returns to plan
//   E. regression — mock plan flow still works end-to-end
//
// Run with the app up (default inline worker, mock AI, seeded admin):
//   npx tsx scripts/e2e-management.mjs [baseUrl]     (add "smoke:management")
// Needs the seeded admin (admin@siteforge.dev / Admin1234!) and DB access.
// Free-plan users hold 1 site / 50k tokens — exactly what the scenarios need.

import process from "node:process";
import "dotenv/config";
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

function makeApi(cookieJar) {
  return async function api(method, path, body, headers = {}) {
    const res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(cookieJar.cookie ? { Cookie: cookieJar.cookie } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie && setCookie.includes("sf_session=")) cookieJar.cookie = setCookie.split(";")[0];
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

const adminJar = { cookie: "" };
const admin = makeApi(adminJar);
let pdb; // PrismaClient — created in main() after the env guard

// Minimal .env loader — DATABASE_URL + AUTH_SECRET must match what the app
// runs with (same foreign-URL guard lib/db.ts applies).
function ensureEnv() {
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
  if (!process.env.AUTH_SECRET) {
    throw new Error("AUTH_SECRET missing — run with the app's .env (the script loads it) or export it.");
  }
}

async function waitJob(apiFn, path, timeoutMs = 120_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const { json } = await apiFn("GET", path);
    if (json?.job?.status === "DONE" || json?.job?.status === "FAILED") return json.job;
    await new Promise((r) => setTimeout(r, 700));
  }
  return { status: "TIMEOUT" };
}

/** Fresh user (free plan) + signed session cookie, same HS256 contract as
 *  lib/auth.createSession — keeps the register endpoint out of the loop. */
async function seedUser(name) {
  const email = `e2emgmt-${stamp}-${name}@siteforge.dev`;
  const u = await pdb.user.create({
    data: { email, passwordHash: bcrypt.hashSync("Test1234!x", 10), name: `E2EMgmt ${name}`, role: "USER" },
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
  const jar = { cookie: `sf_session=${token}` };
  return { user: u, api: makeApi(jar) };
}

async function createPlannedSite(apiFn, name) {
  const w = await apiFn("POST", "/api/wizard/plan", {
    intake: {
      siteName: name,
      businessType: "cafe",
      description: `management e2e site ${name}`,
      audience: "visitors",
      pages: ["home"],
      contentLocales: ["en"],
      domainMode: "SUBDOMAIN",
      theme: "light",
    },
  });
  if (w.status !== 200 || !w.json?.siteId) return { status: w.status, json: w.json, siteId: undefined };
  const siteId = w.json.siteId;
  const job = await waitJob(apiFn, `/api/sites/${siteId}/plan-job`);
  if (job.status !== "DONE") throw new Error(`plan not DONE: ${job.status}`);
  return { status: w.status, json: w.json, siteId };
}

async function main() {
  ensureEnv();
  const { PrismaClient } = await import("../src/generated/prisma/client");
  const { PrismaPg } = await import("@prisma/adapter-pg");
  pdb = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

  try {
    const adminLogin = await admin("POST", "/api/auth/login", { email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    check("admin login works", adminLogin.status === 200, String(adminLogin.status));

    // ================= A. owner soft delete frees the plan limit =================
    console.log("\n== A. soft delete by owner: hidden + count freed ==");
    const { user: u1, api: u1api } = await seedUser(`u1-${stamp}`);
    const s1 = await createPlannedSite(u1api, `Mgmt A1 ${stamp}`);
    check("first site created+planned (free limit 1)", s1.status === 200 && !!s1.siteId, String(s1.status));
    const s1extra = await createPlannedSite(u1api, `Mgmt A-extra ${stamp}`);
    check("second site refused at plan limit", s1extra.status === 403 && s1extra.json?.code === "SITES_LIMIT_REACHED",
      `${s1extra.status} ${s1extra.json?.code ?? ""}`);

    const del = await u1api("DELETE", `/api/sites/${s1.siteId}`);
    check("owner DELETE returns success (soft)", del.status === 200, String(del.status));

    const row1 = await pdb.site.findUnique({ where: { id: s1.siteId } });
    check("site row still exists with status DELETED", row1?.status === "DELETED", row1?.status ?? "missing");
    check("deletedAt stamped, data kept (spec intact)", row1?.deletedAt != null && row1?.specJson != null,
      `deletedAt=${row1?.deletedAt ? "set" : "null"} spec=${row1?.specJson ? "kept" : "gone"}`);
    check("unpublished on delete", row1?.published === false, String(row1?.published));

    const gone = await u1api("GET", `/api/sites/${s1.siteId}`);
    check("owner GET on deleted site 404s", gone.status === 404, String(gone.status));

    const preview = await u1api("GET", `/preview/${u1.id}/${row1.slug}`);
    check("preview of deleted site 404s for owner", preview.status === 404, String(preview.status));

    const freed = await createPlannedSite(u1api, `Mgmt A2 ${stamp}`);
    check("deleted site no longer counts — second site now allowed", freed.status === 200 && !!freed.siteId,
      `${freed.status}`);
    const activeCount = await pdb.site.count({ where: { ownerId: u1.id, status: { not: "DELETED" } } });
    check("active site count = 1 after delete+create", activeCount === 1, String(activeCount));

    // ================= B. admin delete + RESTORE =================
    console.log("\n== B. admin soft delete + restore ==");
    const s2 = freed.siteId;
    const admDel = await admin("DELETE", `/api/admin/sites?siteId=${s2}`);
    check("admin DELETE works", admDel.status === 200, `${admDel.status} ${JSON.stringify(admDel.json ?? "")}`);
    const row2 = await pdb.site.findUnique({ where: { id: s2 } });
    check("admin delete is soft too (row + DELETED)", !!row2 && row2.status === "DELETED", row2?.status ?? "missing");
    const ownerView = await u1api("GET", `/api/sites/${s2}`);
    check("owner cannot see admin-deleted site", ownerView.status === 404, String(ownerView.status));

    const admRestore = await admin("PATCH", "/api/admin/sites", { siteId: s2, action: "restore" });
    check("admin restore returns success", admRestore.status === 200, String(admRestore.status));
    const row2b = await pdb.site.findUnique({ where: { id: s2 } });
    check("restored: status READY, deletedAt cleared, still unpublished",
      row2b?.status === "READY" && row2b?.deletedAt === null && row2b?.published === false,
      `status=${row2b?.status} deletedAt=${row2b?.deletedAt} published=${row2b?.published}`);
    const backAgain = await u1api("GET", `/api/sites/${s2}`);
    check("owner sees the restored site again", backAgain.status === 200, String(backAgain.status));

    const doubleRestore = await admin("PATCH", "/api/admin/sites", { siteId: s2, action: "restore" });
    check("restore on a non-deleted site is refused", doubleRestore.status === 400, String(doubleRestore.status));

    // ================= C. guard rails on deleted sites =================
    console.log("\n== C. guard rails ==");
    const s3 = await createPlannedSite(u1api, `Mgmt C1 ${stamp}`);
    check("third site created (limit 1 consumed of free? no — override not yet set)",
      s3.status === 403, `${s3.status} ${s3.json?.code ?? ""}`);
    // Free limit is 1 and S2 is active → refused. Grant the override NOW (also covers D setup).
    const setLim = await admin("PATCH", "/api/admin/users", {
      userId: u1.id, action: "setLimits", sitesLimit: 3, tokenQuota: 123456,
    });
    check("admin setLimits (3 sites, 123456 tokens) accepted", setLim.status === 200, String(setLim.status));

    const s3b = await createPlannedSite(u1api, `Mgmt C1b ${stamp}`);
    check("override lifts the limit — third site created", s3b.status === 200 && !!s3b.siteId, String(s3b.status));

    const admDel3 = await admin("DELETE", `/api/admin/sites?siteId=${s3b.siteId}`);
    check("admin deletes S3 for the guard-rail scenarios", admDel3.status === 200, String(admDel3.status));

    const buildOnDeleted = await u1api("POST", `/api/sites/${s3b.siteId}/build`, {});
    check("owner build on deleted site 404s (site invisible)",
      buildOnDeleted.status === 404 && buildOnDeleted.json?.code === "SITE_NOT_FOUND",
      `${buildOnDeleted.status} ${buildOnDeleted.json?.code ?? ""}`);
    // The SITE_DELETED enqueue guard is the admin-visible layer (owners 404).
    const buildOnDeletedAdmin = await admin("POST", `/api/sites/${s3b.siteId}/build`, {});
    check("admin build enqueue on deleted site refused (SITE_DELETED)",
      buildOnDeletedAdmin.status === 409 && buildOnDeletedAdmin.json?.code === "SITE_DELETED",
      `${buildOnDeletedAdmin.status} ${buildOnDeletedAdmin.json?.code ?? ""}`);

    const chatOnDeleted = await u1api("POST", `/api/sites/${s3b.siteId}/chat`, { message: "make it warmer" });
    check("chat on deleted site 404s for owner", chatOnDeleted.status === 404, String(chatOnDeleted.status));

    const pubOnDeleted = await admin("PATCH", "/api/admin/sites", { siteId: s3b.siteId, published: true });
    check("publish toggle on deleted site refused", pubOnDeleted.status === 400, String(pubOnDeleted.status));

    const qCancelled = await pdb.buildJob.count({
      where: { siteId: s3b.siteId, status: "QUEUED" },
    });
    check("no QUEUED jobs remain on the deleted site (cancelled at delete)", qCancelled === 0, String(qCancelled));

    // ================= D. per-user limits — effective surface =================
    console.log("\n== D. per-user limits: effective values + clear ==");
    const detail = await admin("GET", `/api/admin/users?id=${u1.id}`);
    const lim = detail.json?.limits;
    check("admin detail exposes effective limits", detail.status === 200 && !!lim, String(detail.status));
    check("effective sitesLimit = 3 (override)", lim?.sitesLimit === 3 && lim?.sitesLimitSource === "override",
      `${lim?.sitesLimit}/${lim?.sitesLimitSource}`);
    check("effective tokenQuota = 123456 (override)", lim?.tokenQuota === 123456 && lim?.tokenQuotaSource === "override",
      `${lim?.tokenQuota}/${lim?.tokenQuotaSource}`);
    check("activeSites excludes deleted (S3 deleted → 1 active: S2)", lim?.activeSites === 1, String(lim?.activeSites));

    const invalid = await admin("PATCH", "/api/admin/users", {
      userId: u1.id, action: "setLimits", sitesLimit: -2,
    });
    check("negative override refused (INVALID_LIMIT)", invalid.status === 400, `${invalid.status} ${invalid.json?.code ?? ""}`);

    const clear = await admin("PATCH", "/api/admin/users", {
      userId: u1.id, action: "setLimits", sitesLimit: null, tokenQuota: null,
    });
    check("clearing overrides accepted", clear.status === 200, String(clear.status));
    const detail2 = await admin("GET", `/api/admin/users?id=${u1.id}`);
    const lim2 = detail2.json?.limits;
    check("after clear: back to plan values (1 site / 50000 tokens)",
      lim2?.sitesLimit === 1 && lim2?.sitesLimitSource === "plan" && lim2?.tokenQuota === 50_000 && lim2?.tokenQuotaSource === "plan",
      `${lim2?.sitesLimit}/${lim2?.tokenQuota}`);

    const blocked = await admin("PATCH", "/api/admin/users", {
      userId: "nonexistent-user", action: "setLimits", sitesLimit: 5,
    });
    check("setLimits on unknown user 404s", blocked.status === 404, String(blocked.status));

    // ================= E. regression: mock flow still works =================
    console.log("\n== E. regression: full mock plan flow ==");
    const s4 = await createPlannedSite(u1api, `Mgmt E1 ${stamp}`);
    check("limit now 1 again — creation refused keeps guard honest", s4.status === 403, String(s4.status));
    const { user: u2, api: u2api } = await seedUser(`u2-${stamp}`);
    const reg = await createPlannedSite(u2api, `Mgmt Regress ${stamp}`);
    check("fresh user plan flow DONE (mock)", reg.status === 200, String(reg.status));
    const job = await waitJob(u2api, `/api/sites/${reg.siteId}/plan-job`);
    check("plan job DONE", job.status === "DONE", job.status);
    const specRow = await pdb.site.findUnique({ where: { id: reg.siteId }, select: { specJson: true } });
    check("planned spec sanitizes cleanly", !!sanitizeSpec(specRow?.specJson), specRow?.specJson ? "ok" : "null");
    void u2;
  } finally {
    await pdb.$disconnect();
  }

  console.log(`\n${failed === 0 ? "ALL CHECKS PASSED" : `${failed} CHECK(S) FAILED`}`);
  if (failed > 0) process.exit(1);
}

main().catch((e) => {
  console.error("e2e-management fatal:", e);
  process.exit(1);
});
