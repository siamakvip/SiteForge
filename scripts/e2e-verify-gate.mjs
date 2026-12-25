// End-to-end HTTP smoke for the VERIFY gate (ENGINE-PIVOT P4):
//   A. GOOD static site: build → VERIFY PASSED on the version row → publish OK
//   B. BAD site (deterministic "verify-bad" fixture: horizontal overflow +
//      console.error + foreign-origin fetch + img without alt):
//      build → 2 automatic repair rounds → transparent FAILED with the full
//      structured report → publish REJECTED with PUBLISH_BLOCKED_VERIFY
//   C. gate evidence: per-page × 360/768/1440 screenshots on disk
//
// Run with the app up (inline worker, mock AI, seeded admin):
//   npm run smoke:verify
//   npx tsx scripts/e2e-verify-gate.mjs [baseUrl]

import process from "node:process";
import "dotenv/config";
import { readFileSync, existsSync } from "node:fs";
import { SignJWT } from "jose";
import bcrypt from "bcryptjs";

const BASE = process.argv[2] ?? "http://127.0.0.1:3000";
const stamp = Date.now();

let failed = 0;

function check(label, cond, detail) {
  console.log(`${cond ? "PASS" : "FAIL"} — ${label}${detail !== undefined ? ` (${detail})` : ""}`);
  if (!cond) failed += 1;
}

function ensureDatabaseUrl() {
  try {
    const text = readFileSync(new URL("../.env", import.meta.url), "utf8");
    for (const m of text.matchAll(/^[ \t]*(?:export[ \t]+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/gm)) {
      const key = m[1];
      let value = m[2].trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
      if (process.env[key] === undefined) process.env[key] = value.replace(/\r$/, "");
    }
  } catch {
    /* no .env */
  }
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith("file:")) {
    process.env.DATABASE_URL = "postgresql://siteforge@127.0.0.1:5433/siteforge";
  }
}

let pdb;
async function seedUserContext(name) {
  const email = `e2everify-${stamp}-${name}@siteforge.dev`;
  const u = await pdb.user.create({
    data: { email, passwordHash: bcrypt.hashSync("Test1234!x", 10), name: `E2E Verify ${name}`, role: "USER" },
  });
  const plan = await pdb.plan.findUnique({ where: { slug: "pro" } });
  if (plan) {
    await pdb.subscription.create({
      data: { userId: u.id, planId: plan.id, status: "ACTIVE", currentPeriodEnd: new Date(Date.now() + 30 * 86_400_000) },
    });
  }
  const secret = new TextEncoder().encode(process.env.AUTH_SECRET);
  const token = await new SignJWT({ email: u.email, role: "USER", name: u.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(u.id)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
  return async function api(method, path, body, headers = {}) {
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
      /* HTML pages */
    }
    return { status: res.status, json, res, text: raw };
  };
}

async function waitJob(apiFn, path, timeoutMs = 300_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const { json } = await apiFn("GET", path);
    if (json?.job?.status === "DONE" || json?.job?.status === "FAILED") return json.job;
    await new Promise((r) => setTimeout(r, 700));
  }
  return { status: "TIMEOUT" };
}

async function planAndBuild(apiFn, siteName, pages) {
  const w = await apiFn("POST", "/api/wizard/plan", {
    intake: {
      siteName,
      businessType: "cafe",
      description: "verify gate e2e",
      audience: "testers",
      pages,
      contentLocales: ["en"],
      domainMode: "SUBDOMAIN",
      theme: "light",
    },
  });
  if (w.status !== 200 || !w.json?.siteId) throw new Error(`wizard failed: ${JSON.stringify(w.json?.error ?? w.status)}`);
  const siteId = w.json.siteId;
  await waitJob(apiFn, `/api/sites/${siteId}/plan-job`, 120_000);
  const row = await pdb.site.findUnique({ where: { id: siteId }, select: { blueprintJson: true, ownerId: true, slug: true } });
  const b = await apiFn("POST", `/api/sites/${siteId}/build`);
  if (b.status !== 200) throw new Error(`build enqueue failed: ${JSON.stringify(b.json?.error)}`);
  const job = await waitJob(apiFn, `/api/sites/${siteId}/job`);
  const version = await pdb.siteVersion.findFirst({
    where: { siteId },
    orderBy: { versionNo: "desc" },
    select: { versionNo: true, verifyStatus: true, verifyJson: true },
  });
  const jobRow = await pdb.buildJob.findFirst({ where: { siteId }, orderBy: { createdAt: "desc" } });
  return { siteId, site: row, job, version, jobRow };
}

async function main() {
  ensureDatabaseUrl();
  const { PrismaClient } = await import("../src/generated/prisma/client");
  const { PrismaPg } = await import("@prisma/adapter-pg");
  pdb = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

  const owner = await seedUserContext("owner");

  // ---------- A. GOOD site — the gate passes ----------
  const good = await planAndBuild(owner, `VerifyGateCafe ${stamp}`, ["home", "menu"]);
  check("good site blueprint is static", good.site?.blueprintJson?.engine === "static", String(good.site?.blueprintJson?.engine));
  check("good build DONE", good.job.status === "DONE", good.job.status);
  check("build ran the verify phase", (good.job.phases ?? []).some((p) => p.key === "verify"), JSON.stringify((good.job.phases ?? []).map((p) => p.key)));
  check("result records verify=PASSED", good.job?.result?.verify?.status === "PASSED", JSON.stringify(good.job?.result?.verify ?? null));
  check("no repair rounds needed", good.job?.result?.verify?.repairRounds === 0, String(good.job?.result?.verify?.repairRounds));
  check("version row carries verifyStatus=PASSED", good.version?.verifyStatus === "PASSED", String(good.version?.verifyStatus));
  const report = good.version?.verifyJson ?? {};
  check("report covers every page at 360/768/1440",
    (report.pages ?? []).length === 2 && (report.pages?.[0]?.widths ?? []).every((w) => [360, 768, 1440].includes(w.width)),
    `${(report.pages ?? []).length} pages, ${(report.pages?.[0]?.widths ?? []).length} widths`);
  check("report counts are clean", (report.counts?.console ?? 1) === 0 && (report.counts?.external ?? 1) === 0 && (report.counts?.overflow ?? 1) === 0,
    JSON.stringify(report.counts ?? null));
  const shotRel = report.pages?.[0]?.widths?.[0]?.screenshot;
  check("screenshot evidence recorded + on disk",
    typeof shotRel === "string" && existsSync(shotRel), shotRel ?? "missing");
  const pub = await owner("POST", `/api/sites/${good.siteId}/publish`, { publish: true });
  check("publish ACCEPTED for a verified bundle", pub.status === 200 && pub.json?.site?.published === true,
    JSON.stringify(pub.json?.error ?? pub.json?.site?.published));

  // ---------- B. BAD site — the gate rejects ----------
  const bad = await planAndBuild(owner, `verify-bad site ${stamp}`, ["home", "menu"]);
  check("bad site blueprint is static", bad.site?.blueprintJson?.engine === "static", String(bad.site?.blueprintJson?.engine));
  check("bad build transparently FAILED", bad.job.status === "FAILED", bad.job.status);
  check("result records verify=FAILED", bad.job?.result?.verify?.status === "FAILED", JSON.stringify(bad.job?.result?.verify ?? null));
  check("exactly 2 repair rounds, then FAILED", bad.job?.result?.verify?.repairRounds === 2,
    String(bad.job?.result?.verify?.repairRounds));
  check("verify phase marked FAILED in the pipeline UI", (bad.job.phases ?? []).find((p) => p.key === "verify")?.status === "FAILED",
    (bad.job.phases ?? []).find((p) => p.key === "verify")?.status);
  const logText = JSON.stringify(bad.jobRow?.logJson ?? []);
  check("build log shows the repair rounds", logText.includes("repair round 1/2") && logText.includes("repair round 2/2"), "log");
  check("version row carries verifyStatus=FAILED", bad.version?.verifyStatus === "FAILED", String(bad.version?.verifyStatus));
  const badReport = bad.version?.verifyJson ?? {};
  const counts = badReport.counts ?? {};
  check("report caught the console error", (counts.console ?? 0) >= 1, JSON.stringify(counts));
  check("report caught the foreign-origin fetch", (counts.external ?? 0) >= 1, String(counts.external));
  check("report caught the horizontal overflow", (counts.overflow ?? 0) >= 1, String(counts.overflow));
  check("report caught the a11y violation (img without alt)", (counts.a11y ?? 0) >= 1, String(counts.a11y));
  const homePageReport = (badReport.pages ?? []).find((p) => p.slug === "home");
  check("failing page is named in the report", !!homePageReport && homePageReport.ok === false, homePageReport ? "home" : "missing");
  const blocked = await owner("POST", `/api/sites/${bad.siteId}/publish`, { publish: true });
  check("publish REJECTED for the failed bundle (403 PUBLISH_BLOCKED_VERIFY)",
    blocked.status === 403 && JSON.stringify(blocked.json).includes("PUBLISH_BLOCKED_VERIFY"),
    `${blocked.status} ${JSON.stringify(blocked.json?.error ?? "")}`);

  console.log(failed === 0 ? "\nALL PASS" : `\n${failed} CHECK(S) FAILED`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
