// End-to-end HTTP smoke for the REACT engine (ENGINE-PIVOT P5):
//   A. plan picks engine=react for an app-like intake (deterministic heuristic)
//   B. build: agent TSX → esbuild SSR + hydration bundles → SiteBundle
//      (pages/*.html + assets/styles.css + assets/<slug>.js) → VERIFY PASSED
//   C. preview serves complete SSR HTML; hydration makes it interactive
//      (Playwright: filter click re-renders the list)
//   D. publish → public serving + serve-time widget injection works unchanged
//   E. rollback/re-restore round-trip on the react bundle (ledger integrity)
//
// Run with the app up (inline worker, mock AI, seeded admin):
//   npm run smoke:react
//   npx tsx scripts/e2e-react-engine.mjs [baseUrl]

import process from "node:process";
import "dotenv/config";
import { readFileSync } from "node:fs";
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
  const email = `e2ereact-${stamp}-${name}@siteforge.dev`;
  const u = await pdb.user.create({
    data: { email, passwordHash: bcrypt.hashSync("Test1234!x", 10), name: `E2E React ${name}`, role: "USER" },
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

async function main() {
  ensureDatabaseUrl();
  const { PrismaClient } = await import("../src/generated/prisma/client");
  const { PrismaPg } = await import("@prisma/adapter-pg");
  pdb = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

  const owner = await seedUserContext("owner");

  // ---------- A. plan — the app-like intake selects the react engine ----------
  const w = await owner("POST", "/api/wizard/plan", {
    intake: {
      siteName: `React Filter Demo ${stamp}`,
      businessType: "cafe",
      description: "interactive site with a live filterable menu",
      audience: "testers",
      pages: ["home", "contact"],
      contentLocales: ["en"],
      domainMode: "SUBDOMAIN",
      theme: "dark",
    },
  });
  if (w.status !== 200 || !w.json?.siteId) throw new Error(`wizard failed: ${JSON.stringify(w.json?.error ?? w.status)}`);
  const siteId = w.json.siteId;
  await waitJob(owner, `/api/sites/${siteId}/plan-job`, 120_000);
  const siteRow0 = await pdb.site.findUnique({ where: { id: siteId }, select: { blueprintJson: true, ownerId: true, slug: true, previewToken: true } });
  const bp = siteRow0?.blueprintJson ?? {};
  check("plan picked engine=react", bp.engine === "react", String(bp.engine));
  const contactWidget = (bp.widgets ?? []).find((wl) => wl.widget === "contact-form");
  check("blueprint declares the contact-form widget", !!contactWidget && contactWidget.pagePath === "contact",
    contactWidget ? contactWidget.id : "missing");

  // ---------- B. build — TSX → esbuild → SiteBundle ----------
  const b = await owner("POST", `/api/sites/${siteId}/build`);
  check("build enqueued", b.status === 200, JSON.stringify(b.json?.error ?? ""));
  const buildJob = await waitJob(owner, `/api/sites/${siteId}/job`);
  check("react build DONE", buildJob.status === "DONE", buildJob.status);
  check("pipeline phases are the react ones", ["pages", "compile", "sanitize", "assemble", "verify"].every((k) => (buildJob.phases ?? []).some((p) => p.key === k)),
    JSON.stringify((buildJob.phases ?? []).map((p) => p.key)));
  check("result records engine=react", buildJob?.result?.engine === "react", JSON.stringify(buildJob?.result ?? null));
  check("VERIFY gate passed", buildJob?.result?.verify?.status === "PASSED", JSON.stringify(buildJob?.result?.verify ?? null));

  const siteRow = await pdb.site.findUnique({ where: { id: siteId }, select: { bundleJson: true } });
  const bundle = siteRow?.bundleJson;
  check("Site.bundleJson is a valid react bundle", bundle?.bundleVersion === 1 && bundle.engine === "react", String(bundle?.engine));
  check("manifest carries SSR pages + shared css + per-page hydration js",
    bundle?.files?.some((f) => f.path === "pages/home.html") &&
      bundle?.files?.some((f) => f.path === "assets/styles.css") &&
      bundle?.files?.some((f) => f.path === "assets/home.js") &&
      bundle?.files?.some((f) => f.path === "assets/contact.js"),
    JSON.stringify(bundle?.files?.map((f) => f.path) ?? []));
  const version = await pdb.siteVersion.findFirst({
    where: { siteId },
    orderBy: { versionNo: "desc" },
    select: { versionNo: true, verifyStatus: true },
  });
  check("version row carries verifyStatus=PASSED", version?.verifyStatus === "PASSED", String(version?.verifyStatus));

  // ---------- C. preview — SSR HTML + real hydration ----------
  const { ownerId, slug } = siteRow0;
  const homePreview = await owner("GET", `/preview/${ownerId}/${slug}/home`);
  check("preview 200 with the react document", homePreview.status === 200 && homePreview.text.includes('id="sf-root"'), String(homePreview.status));
  check("SSR content complete without JS", homePreview.text.includes("rf-list") && homePreview.text.includes("Pistachio soup"), "SSR body");
  // serve-time injection replaces the EMPTY slot with the real widget markup
  check("contact page has the injected working widget in preview (disabled mode)",
    (await owner("GET", `/preview/${ownerId}/${slug}/contact`)).text.includes("sfw-cf"),
    "injected");

  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newContext({ viewport: { width: 1280, height: 800 } }).then((c) => c.newPage());
    await page.goto(`${BASE}/preview/${ownerId}/${slug}/home?key=${siteRow0.previewToken}`, { waitUntil: "load", timeout: 30_000 });
    const before = await page.locator('[data-testid="rf-list"] > li').count();
    check("initial SSR list shows every item (6)", before === 6, String(before));
    await page.locator('[data-testid="rf-chip-Mains"]').click();
    await new Promise((r) => setTimeout(r, 400));
    const after = await page.locator('[data-testid="rf-list"] > li').count();
    check("hydration works — filter click re-renders the list (6 → 2)", before === 6 && after === 2, `${before} → ${after}`);
  } finally {
    await browser.close().catch(() => undefined);
  }

  // ---------- D. publish — public serving + widget injection unchanged ----------
  const pub = await owner("POST", `/api/sites/${siteId}/publish`, { publish: true });
  check("publish accepted (verified react bundle)", pub.status === 200 && pub.json?.site?.published === true,
    JSON.stringify(pub.json?.error ?? pub.json?.site?.published));
  const after = await pdb.site.findUnique({ where: { id: siteId }, select: { publicSlug: true } });
  const publicHome = await fetch(`${BASE}/s/${after.publicSlug}`, { redirect: "manual" });
  const publicText = await publicHome.text();
  check("public path mode serves the react bundle", publicHome.status === 200 && publicText.includes('id="sf-root"'), String(publicHome.status));
  const publicContact = await fetch(`${BASE}/s/${after.publicSlug}/contact`);
  const contactText = await publicContact.text();
  check("public contact page has the INJECTED working widget (serve-time injection on react pages)",
    publicContact.status === 200 && contactText.includes("sfw-cf") && contactText.includes("/api/public/contact"),
    String(publicContact.status));

  // ---------- E. rollback round-trip (ledger integrity) ----------
  const vl = await owner("GET", `/api/sites/${siteId}/versions`);
  const versions = vl.json?.versions ?? [];
  const bundleVersionNo = versions[0]?.versionNo;
  const preBundleVersionNo = versions[versions.length - 1]?.versionNo;
  const restorePre = await owner("POST", `/api/sites/${siteId}/versions/${preBundleVersionNo}/restore`);
  check("restore to pre-bundle version works", restorePre.status === 200, JSON.stringify(restorePre.json?.error ?? restorePre.status));
  const afterRestore = await pdb.site.findUnique({ where: { id: siteId }, select: { bundleJson: true } });
  check("bundle cleared after rollback", !afterRestore?.bundleJson?.files?.length, "no bundle");
  const restoreBundle = await owner("POST", `/api/sites/${siteId}/versions/${bundleVersionNo}/restore`);
  check("re-restore of the react bundle version works", restoreBundle.status === 200, String(restoreBundle.status));
  const afterRestore2 = await pdb.site.findUnique({ where: { id: siteId }, select: { bundleJson: true } });
  check("react bundle is live again", !!afterRestore2?.bundleJson?.files?.length, "bundle back");

  console.log(failed === 0 ? "\nALL PASS" : `\n${failed} CHECK(S) FAILED`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
