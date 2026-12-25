// End-to-end HTTP smoke for Phase 4 (publish & productization, roadmap):
//   A. publish lifecycle — publish guard (non-READY refused), publish →
//      publicSlug assigned, public URL works WITHOUT a session cookie,
//      unpublish → public URL 404, re-publish works
//   B. SEO surfaces — sitemap.xml lists the published site, robots.txt
//      disallows app internals
//   C. per-site analytics — public beacon records a view, owner analytics
//      endpoint aggregates it; unauthenticated access refused
//   D. custom domains — invalid domain refused, valid domain → TXT token,
//      verify (no DNS in the sandbox → FAILED), delete
//   E. billing — mock checkout activates instantly, cancel works;
//      switching the provider to zarinpal without credentials fails with
//      PAYMENT_NOT_CONFIGURED (never guesses), then settings are restored
//
// Run with the app up (default inline worker, mock AI, seeded admin):
//   npx tsx scripts/e2e-phase4.mjs [baseUrl]     (needs DATABASE_URL + AUTH_SECRET)

import process from "node:process";
import "dotenv/config";
import { readFileSync } from "node:fs";
import { SignJWT } from "jose";
import bcrypt from "bcryptjs";

const BASE = process.argv[2] ?? "http://127.0.0.1:3000";
const stamp = Date.now();
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@siteforge.dev";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "Admin1234!";

let failed = 0;

function check(label, cond, detail) {
  console.log(`${cond ? "PASS" : "FAIL"} — ${label}${detail !== undefined ? ` (${detail})` : ""}`);
  if (!cond) failed += 1;
}

function makeCookieApi() {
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

let pdb; // PrismaClient — created in main() after the DATABASE_URL guard

/** Same .env loader as e2e-phase3 (the sandbox may export a foreign URL). */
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

/** Seed a user directly in the DB + signed session (register is rate-limited).
 *  planSlug: the free plan holds 1 site; the publish suite needs 2 (live +
 *  draft), so the owner runs on "pro". */
async function seedUserContext(name, planSlug = "pro") {
  const email = `e2e4-${stamp}-${name}@siteforge.dev`;
  const u = await pdb.user.create({
    data: { email, passwordHash: bcrypt.hashSync("Test1234!x", 10), name: `E2E4 ${name}`, role: "USER" },
  });
  const plan = await pdb.plan.findUnique({ where: { slug: planSlug } });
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

async function waitJob(apiFn, path, timeoutMs = 120_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const { json } = await apiFn("GET", path);
    if (json?.job?.status === "DONE" || json?.job?.status === "FAILED") return json.job;
    await new Promise((r) => setTimeout(r, 700));
  }
  return { status: "TIMEOUT" };
}

async function createSite(apiFn, name) {
  const w = await apiFn("POST", "/api/wizard/plan", {
    intake: {
      siteName: name,
      businessType: "cafe",
      description: `${name} — phase 4 e2e publish smoke`,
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
  if (plan.status !== "DONE") throw new Error(`plan not DONE: ${plan.status}`);
  return siteId;
}

/** Admin settings helper — read the current settings row, merge, PUT back
 *  (the settings endpoint replaces all fields it knows, so we always send
 *  the full row we got). */
async function patchSettings(admin, merge) {
  const cur = await admin("GET", "/api/admin/settings");
  const payload = { ...(cur.json?.settings ?? {}), ...merge };
  const res = await admin("PUT", "/api/admin/settings", payload);
  return res.status;
}

async function main() {
  ensureDatabaseUrl();
  const { PrismaClient } = await import("../src/generated/prisma/client");
  const { PrismaPg } = await import("@prisma/adapter-pg");
  pdb = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

  // ---------- contexts ----------
  const owner = await seedUserContext("owner");
  const anon = async (method, path) => {
    const res = await fetch(BASE + path, { method });
    const text = await res.text();
    return { status: res.status, text };
  };
  const admin = makeCookieApi();
  const al = await admin("POST", "/api/auth/login", { email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  if (al.status !== 200) throw new Error(`admin login failed: ${al.status}`);

  // ---------- A. publish lifecycle ----------
  const siteId = await createSite(owner, "Phase4 Publish Cafe");
  const b = await owner("POST", `/api/sites/${siteId}/build`);
  check("build enqueued", b.status === 200, JSON.stringify(b.json?.error ?? ""));
  const buildJob = await waitJob(owner, `/api/sites/${siteId}/job`);
  check("build DONE → READY", buildJob.status === "DONE", buildJob.status);

  // Guard first: a fresh PLANNING site must be refused.
  const draftSiteId = await createSite(owner, "Phase4 Draft Cafe");
  const refused = await owner("POST", `/api/sites/${draftSiteId}/publish`, { publish: true });
  check("publish guard refuses non-READY site (409)", refused.status === 409 && refused.json?.code === "SITE_NOT_READY",
    `${refused.status} ${refused.json?.code ?? ""}`);

  const pub = await owner("POST", `/api/sites/${siteId}/publish`, { publish: true });
  const publicSlug = pub.json?.site?.publicSlug ?? null;
  check("publish OK + publicSlug assigned", pub.status === 200 && !!publicSlug, `${pub.status} slug=${publicSlug}`);
  check("published flag set", pub.json?.site?.published === true);

  const anonHome = await anon("GET", `/s/${publicSlug}`);
  check("public URL serves without login", anonHome.status === 200, String(anonHome.status));
  check("public page renders the site", anonHome.text.includes("Phase4 Publish Cafe"));
  const anonPage = await anon("GET", `/s/${publicSlug}/contact`);
  check("public subpage serves (contact)", anonPage.status === 200, String(anonPage.status));

  const unpub = await owner("POST", `/api/sites/${siteId}/publish`, { publish: false });
  check("unpublish OK", unpub.status === 200 && unpub.json?.site?.published === false);
  const anonAfter = await anon("GET", `/s/${publicSlug}`);
  check("public URL 404 after unpublish", anonAfter.status === 404, String(anonAfter.status));

  // Privacy: an UNPUBLISHED site is invisible on the preview surface too —
  // loadPreviewSite allows owner/admin sessions only; anonymous gets 404.
  const siteRow = await pdb.site.findUnique({ where: { id: siteId }, select: { ownerId: true, slug: true } });
  const anonPreview = await anon("GET", `/preview/${siteRow.ownerId}/${siteRow.slug}`);
  check("unpublished preview stays private (no anonymous 200)", anonPreview.status !== 200, String(anonPreview.status));

  const repub = await owner("POST", `/api/sites/${siteId}/publish`, { publish: true });
  check("re-publish OK", repub.status === 200 && repub.json?.site?.published === true);

  // ---------- B. SEO surfaces ----------
  const sitemap = await anon("GET", "/sitemap.xml");
  check("sitemap.xml served", sitemap.status === 200 && sitemap.text.includes(`<loc>${BASE}/s/${publicSlug}</loc>`),
    String(sitemap.status));
  const robots = await anon("GET", "/robots.txt");
  check("robots.txt served with Sitemap + Disallow /dashboard",
    robots.status === 200 && robots.text.includes("Sitemap:") && robots.text.includes("Disallow: /dashboard"),
    String(robots.status));

  // ---------- C. per-site analytics ----------
  const track1 = await fetch(`${BASE}/api/public/track`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicSlug, path: "/", referrer: "https://google.com/search?q=x" }),
  });
  check("track beacon 204", track1.status === 204, String(track1.status));
  await fetch(`${BASE}/api/public/track`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicSlug, path: "/contact" }),
  });
  await fetch(`${BASE}/api/public/track`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicSlug: publicSlug, path: "/" }),
  });

  const stats = await owner("GET", `/api/sites/${siteId}/analytics?days=7`);
  const st = stats.json?.stats;
  check("owner analytics aggregates views", stats.status === 200 && (st?.total ?? 0) >= 3,
    `total=${st?.total ?? "?"}`);
  check("analytics top paths recorded", (st?.topPaths ?? []).some((p) => p.path === "/"));
  check("referrer reduced to host", (st?.topReferrers ?? []).some((r) => r.referrer === "google.com"),
    JSON.stringify(st?.topReferrers ?? []));
  const statsAnon = await fetch(`${BASE}/api/sites/${siteId}/analytics`);
  check("analytics refuses anonymous access", statsAnon.status === 401 || statsAnon.status === 403, String(statsAnon.status));

  // Track for an unknown slug is silently dropped.
  const trackBad = await fetch(`${BASE}/api/public/track`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicSlug: "does-not-exist", path: "/" }),
  });
  check("track drops unknown sites (204)", trackBad.status === 204, String(trackBad.status));

  // ---------- D. custom domains ----------
  const domBad = await owner("POST", `/api/sites/${siteId}/domains`, { domain: "not a domain!!" });
  check("invalid domain refused (400)", domBad.status === 400, `${domBad.status} ${domBad.json?.code ?? ""}`);
  const domOk = await owner("POST", `/api/sites/${siteId}/domains`, { domain: "Cafe-Example.COM" });
  const dom = domOk.json?.domain;
  check("domain accepted + normalized", domOk.status === 201 && dom?.domain === "cafe-example.com", JSON.stringify(dom?.domain));
  check("TXT challenge returned", !!dom?.txtName && (dom?.txtValue ?? "").startsWith("sf-verify "),
    `${dom?.txtName} = ${dom?.txtValue}`);
  const domDup = await owner("POST", `/api/sites/${siteId}/domains`, { domain: "cafe-example.com" });
  check("duplicate domain refused (409)", domDup.status === 409 && domDup.json?.code === "DOMAIN_TAKEN",
    `${domDup.status} ${domDup.json?.code ?? ""}`);

  const ver = await owner("POST", `/api/sites/${siteId}/domains/${dom.id}/verify`);
  check("verify without DNS → FAILED (not crash)", ver.status === 200 && ver.json?.domain?.status === "FAILED",
    `${ver.status} ${ver.json?.domain?.status ?? ""} ${ver.json?.domain?.reason ?? ""}`);

  const domList = await owner("GET", `/api/sites/${siteId}/domains`);
  check("domain list shows the row", domList.status === 200 && domList.json?.domains?.length === 1);
  const domDel = await owner("DELETE", `/api/sites/${siteId}/domains/${dom.id}`);
  check("domain delete OK", domDel.status === 200);

  // ---------- E. billing ----------
  const co = await owner("POST", "/api/billing/checkout", { planSlug: "starter" });
  check("mock checkout instant-activates", co.status === 200 && co.json?.mode === "instant", JSON.stringify(co.json?.mode));
  const subRow = await pdb.subscription.findFirst({
    where: { userId: (await pdb.user.findFirst({ where: { email: `e2e4-${stamp}-owner@siteforge.dev` } })).id, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
  });
  check("subscription ACTIVE after mock checkout", subRow?.status === "ACTIVE", subRow?.status ?? "none");

  const can = await owner("POST", "/api/billing/cancel");
  check("cancel subscription OK", can.status === 200 && can.json?.success === true);
  const subAfter = await pdb.subscription.findUnique({ where: { id: subRow.id }, select: { status: true } });
  check("subscription CANCELED after cancel", subAfter?.status === "CANCELED", subAfter?.status ?? "?");

  // Provider switch: zarinpal without credentials must fail LOUDLY, not guess.
  const s1 = await patchSettings(admin, { paymentProvider: "zarinpal" });
  const zp = await owner("POST", "/api/billing/checkout", { planSlug: "starter" });
  check("zarinpal without credentials → PAYMENT_NOT_CONFIGURED (503)",
    s1 === 200 && zp.status === 503 && zp.json?.code === "PAYMENT_NOT_CONFIGURED",
    `${s1}/${zp.status} ${zp.json?.code ?? ""}`);
  const back = await patchSettings(admin, { paymentProvider: "mock" });
  check("provider restored to mock", back === 200);
  const co2 = await owner("POST", "/api/billing/checkout", { planSlug: "starter" });
  check("mock checkout works again after restore", co2.status === 200 && co2.json?.mode === "instant");

  // ---------- F. abuse reporting (legal safety net) ----------
  const rep = await fetch(`${BASE}/api/report`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: `${BASE}/s/${publicSlug}`, email: "abuse@example.com", details: "Phase4 e2e test report" }),
  });
  check("abuse report accepted (204)", rep.status === 204, String(rep.status));

  const repList = await admin("GET", "/api/admin/reports");
  const mine = (repList.json?.reports ?? []).find((r) => r.url === `${BASE}/s/${publicSlug}`);
  check("report appears in the admin queue", repList.status === 200 && !!mine, JSON.stringify(repList.json?.reports?.[0]?.url));

  const triage = await admin("PATCH", "/api/admin/reports", { id: mine.id, action: "unpublish" });
  check("admin unpublish via abuse queue", triage.status === 200 && triage.json?.unpublished === true,
    `${triage.status} ${JSON.stringify(triage.json ?? {})}`);
  const siteAfterAbuse = await pdb.site.findUnique({ where: { id: siteId }, select: { published: true } });
  check("reported site is offline", siteAfterAbuse?.published === false);

  // ---------- cleanup: leave no e2e sites in the public namespace ----------
  await owner("POST", `/api/sites/${siteId}/publish`, { publish: false });
  await owner("DELETE", `/api/sites/${siteId}`);
  await owner("DELETE", `/api/sites/${draftSiteId}`);

  console.log(`\n${failed === 0 ? "ALL PASS" : `${failed} FAILURE(S)`}`);
  await pdb.$disconnect();
  process.exit(failed === 0 ? 0 : 1);
}

main().catch(async (e) => {
  console.error("E2E crashed:", e);
  if (pdb) await pdb.$disconnect().catch(() => {});
  process.exit(1);
});
