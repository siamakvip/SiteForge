// End-to-end HTTP smoke for Phase 5 (beyond MVP, roadmap):
//   A. advanced versioning — rename (milestone label), version detail,
//      structural diff between versions, version preview page (owner-only),
//      anonymous access refused
//   B. chat function-calling ops — deletePage (page + nav entry gone after
//      apply, reflected in the version diff), replaceImage (background image
//      regen lands as its own version with sf-media refs)
//   C. page-by-page build — build completes, per-page enrich stats recorded
//   D. template library — /api/templates lists seeded industry templates,
//      wizard page surfaces them, planning with a template style-ref works
//   E. SMTP configuration + form submission email path — settings round-trip,
//      contact submission stored even with a dead SMTP host (best-effort mail)
//
// Run with the app up (inline worker, mock AI, seeded admin):
//   npx tsx scripts/e2e-phase5.mjs [baseUrl]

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
      /* HTML pages */
    }
    return { status: res.status, json, res, text: raw };
  };
}

let pdb;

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

async function seedUserContext(name, planSlug = "pro") {
  const email = `e2e5-${stamp}-${name}@siteforge.dev`;
  const u = await pdb.user.create({
    data: { email, passwordHash: bcrypt.hashSync("Test1234!x", 10), name: `E2E5 ${name}`, role: "USER" },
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

async function createSite(apiFn, name, extraIntake = {}) {
  const w = await apiFn("POST", "/api/wizard/plan", {
    intake: {
      siteName: name,
      businessType: "cafe",
      description: `${name} — phase 5 e2e smoke`,
      audience: "visitors",
      pages: ["home", "about", "contact"],
      contentLocales: ["en"],
      domainMode: "SUBDOMAIN",
      theme: "light",
      ...extraIntake,
    },
  });
  if (w.status !== 200 || !w.json?.siteId) throw new Error(`wizard failed: ${JSON.stringify(w.json?.error ?? w.status)}`);
  const siteId = w.json.siteId;
  const plan = await waitJob(apiFn, `/api/sites/${siteId}/plan-job`);
  if (plan.status !== "DONE") throw new Error(`plan not DONE: ${plan.status}`);
  return siteId;
}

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

  const owner = await seedUserContext("owner");
  const anon = async (method, path) => {
    const res = await fetch(BASE + path, { method, redirect: "manual" });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* HTML pages */
    }
    return { status: res.status, text, json };
  };
  const admin = makeCookieApi();
  const al = await admin("POST", "/api/auth/login", { email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  if (al.status !== 200) throw new Error(`admin login failed: ${al.status}`);

  // ---------- A. site + build (page-by-page enrich) ----------
  const siteId = await createSite(owner, "Phase5 Cafe");
  const b = await owner("POST", `/api/sites/${siteId}/build`);
  check("build enqueued", b.status === 200, JSON.stringify(b.json?.error ?? ""));
  const buildJob = await waitJob(owner, `/api/sites/${siteId}/job`);
  check("build DONE (page-by-page enrich survived)", buildJob.status === "DONE", buildJob.status);
  // ENGINE-PIVOT P2: mock plans default to engine=static, so a NEW site builds
  // through the agent-written-HTML pipeline (no legacy enrich stats). The
  // page-by-page enrich path remains the legacy/react-engine concern.
  if (buildJob?.result?.engine === "static") {
    check("static engine took over (P2 default)", Array.isArray(buildJob.phases) && buildJob.phases.some((p) => p.key === "pages"),
      JSON.stringify((buildJob.phases ?? []).map((p) => p.key)));
  } else {
    check("enrich stats recorded in result", !!buildJob?.result?.enrich?.pages,
      JSON.stringify(buildJob?.result?.enrich ?? null));
  }

  // ---------- B. advanced versioning ----------
  const vl = await owner("GET", `/api/sites/${siteId}/versions`);
  const versions = vl.json?.versions ?? [];
  check("version ledger populated", vl.status === 200 && versions.length >= 2,
    `${versions.length} versions`);
  const first = versions[versions.length - 1];
  const current = versions[0];

  const anonDetail = await anon("GET", `/api/sites/${siteId}/versions/${first.versionNo}`);
  check("version detail refuses anonymous access", anonDetail.status === 401 || anonDetail.status === 403,
    String(anonDetail.status));

  const renamed = await owner("PATCH", `/api/sites/${siteId}/versions/${first.versionNo}`, { label: "milestone one" });
  check("version renamed (milestone label)", renamed.status === 200 && renamed.json?.label === "milestone one",
    JSON.stringify(renamed.json ?? {}));
  const vl2 = await owner("GET", `/api/sites/${siteId}/versions`);
  check("label persists in the list", (vl2.json?.versions ?? []).find((v) => v.versionNo === first.versionNo)?.label === "milestone one");

  const detail = await owner("GET", `/api/sites/${siteId}/versions/${current.versionNo}`);
  check("version detail returns the spec", detail.status === 200 && Array.isArray(detail.json?.spec?.pages) && detail.json.spec.pages.length > 0,
    `${detail.status} pages=${detail.json?.spec?.pages?.length ?? "?"}`);
  check("detail flags the current version", detail.json?.isCurrent === true);

  const sameDiff = await owner("GET", `/api/sites/${siteId}/versions/diff?from=${first.versionNo}&to=${first.versionNo}`);
  check("self-diff is empty", sameDiff.status === 200 && (sameDiff.json?.changes ?? []).length === 0,
    `${sameDiff.status} ${JSON.stringify(sameDiff.json?.changes ?? [])}`);

  const badDiff = await owner("GET", `/api/sites/${siteId}/versions/diff?from=999&to=${current.versionNo}`);
  check("diff with unknown version → clean error", badDiff.status >= 400 && badDiff.status < 500, String(badDiff.status));

  // Version preview page — owner session renders the snapshot.
  const siteRow = await pdb.site.findUnique({ where: { id: siteId }, select: { ownerId: true, slug: true, previewToken: true } });
  const previewPage = await owner("GET", `/dashboard/sites/${siteId}/versions/${first.versionNo}/preview`);
  check("version preview page renders for the owner", previewPage.status === 200 && previewPage.text.includes(`v${first.versionNo}`),
    String(previewPage.status));

  // ---------- C. chat function-calling ops ----------
  const delPage = await owner("POST", `/api/sites/${siteId}/chat`, { message: "please delete the contact page" });
  const delOps = delPage.json?.plan?.ops ?? [];
  check("mock chat proposes deletePage", delPage.status === 200 && delOps.some((o) => o.type === "deletePage"),
    JSON.stringify(delOps.map((o) => o.type)));
  const planId = delPage.json?.plan?.id;
  const applied = await owner("POST", `/api/sites/${siteId}/plans/${planId}/apply`);
  check("deletePage plan applied", applied.status === 200 && applied.json?.opsApplied >= 1,
    `${applied.status} ${JSON.stringify(applied.json?.opsApplied ?? applied.json?.error ?? "")}`);

  const afterDelete = await owner("GET", `/api/sites/${siteId}/versions`);
  const currentAfter = afterDelete.json?.versions?.[0];
  const diffDel = await owner("GET", `/api/sites/${siteId}/versions/diff?from=${current.versionNo}&to=${currentAfter.versionNo}`);
  check("diff shows the removed page", (diffDel.json?.changes ?? []).some((c) => c.kind === "pageRemoved" && c.path === "contact"),
    JSON.stringify(diffDel.json?.changes ?? []));

  // replaceImage → background image regen version (local provider, fast).
  const img = await owner("POST", `/api/sites/${siteId}/chat`, { message: "replace the hero image with something different" });
  const imgOps = img.json?.plan?.ops ?? [];
  check("mock chat proposes replaceImage", img.status === 200 && imgOps.some((o) => o.type === "replaceImage"),
    JSON.stringify(imgOps.map((o) => o.type)));
  const imgApplied = await owner("POST", `/api/sites/${siteId}/plans/${img.json.plan.id}/apply`);
  check("replaceImage plan applied", imgApplied.status === 200, String(imgApplied.status));

  // Poll the ledger for the background "image regen" commit.
  let regenVersion = null;
  for (let i = 0; i < 40 && !regenVersion; i++) {
    const l = await owner("GET", `/api/sites/${siteId}/versions`);
    regenVersion = (l.json?.versions ?? []).find((v) => v.label === "image regen") ?? null;
    if (!regenVersion) await new Promise((r) => setTimeout(r, 500));
  }
  check("background image regen committed as its own version", !!regenVersion,
    regenVersion ? `v${regenVersion.versionNo}` : "not found");
  if (regenVersion) {
    const regenDetail = await owner("GET", `/api/sites/${siteId}/versions/${regenVersion.versionNo}`);
    const hero = regenDetail.json?.spec?.pages?.[0]?.sections?.find((s) => s.type === "hero");
    check("hero image slot refilled with an sf-media ref",
      typeof hero?.props?.image === "string" && hero.props.image.startsWith("sf-media:"),
      String(hero?.props?.image ?? "none"));
  }

  // Version preview stays private from anonymous visitors: the middleware
  // redirects to login — the snapshot content must never appear.
  const anonPreviewV = await anon("GET", `/dashboard/sites/${siteId}/versions/${first.versionNo}/preview`);
  check("version preview never renders for anonymous users",
    anonPreviewV.status !== 200 || !anonPreviewV.text.includes("Read-only snapshot"),
    String(anonPreviewV.status));

  // ---------- D. template library ----------
  const tpl = await anon("GET", "/api/templates");
  const templates = tpl.json?.templates ?? [];
  check("templates API lists industry templates", tpl.status === 200 && templates.length >= 6,
    `${templates.length} templates`);
  check("each template carries pages + bizType", templates.every((t) => Array.isArray(t.pages) && t.pages.length > 0 && !!t.bizType));
  check("template slugs present (restaurant/clinic…)", templates.some((t) => t.slug === "tpl-restaurant") && templates.some((t) => t.slug === "tpl-clinic"));

  const wizardPage = await owner("GET", "/dashboard/new");
  check("wizard surfaces the template library", wizardPage.status === 200 && wizardPage.text.includes("tpl-restaurant"),
    String(wizardPage.status));

  const tplSiteId = await createSite(owner, "Phase5 Template Site", {
    businessType: "restaurant",
    showcaseSlug: "tpl-restaurant",
  });
  check("planning works with a template style reference", !!tplSiteId, tplSiteId ? "site created" : "failed");
  const tplSiteRow = await pdb.site.findUnique({ where: { id: tplSiteId }, select: { specJson: true, intakeJson: true } });
  check("template-driven site got a full spec", Array.isArray(tplSiteRow?.specJson?.pages) && tplSiteRow.specJson.pages.length >= 3,
    `${tplSiteRow?.specJson?.pages?.length ?? 0} pages`);
  await owner("DELETE", `/api/sites/${tplSiteId}`);

  // ---------- E. SMTP config + form email path ----------
  const s1 = await patchSettings(admin, { smtpHost: "127.0.0.1", smtpPort: 59999, smtpFrom: "no-reply@e2e5.test", smtpUser: "", smtpPass: "", smtpSecure: false });
  const s2 = await admin("GET", "/api/admin/settings");
  check("SMTP settings round-trip", s1 === 200 && s2.json?.settings?.smtpHost === "127.0.0.1" && s2.json?.settings?.smtpPort === 59999,
    `${s1} host=${s2.json?.settings?.smtpHost}`);

  // Publish + submit a contact form. SMTP points at a dead port — the
  // submission must still be stored and the public response unaffected.
  const pub = await owner("POST", `/api/sites/${siteId}/publish`, { publish: true });
  const publicSlug = pub.json?.site?.publicSlug ?? null;
  check("site published for the contact test", pub.status === 200 && !!publicSlug);

  const contact = await fetch(`${BASE}/api/public/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicSlug, pageSlug: "contact", name: "E2E5 Sender", email: "sender@e2e5.test", message: "Hello from phase 5!" }),
  });
  check("contact accepted with dead SMTP (204)", contact.status === 204, String(contact.status));
  const submission = await pdb.formSubmission.findFirst({
    where: { siteId, email: "sender@e2e5.test" },
    orderBy: { createdAt: "desc" },
  });
  check("form submission stored", !!submission, submission ? submission.message : "missing");

  const msgs = await owner("GET", `/api/sites/${siteId}/messages`);
  check("owner sees the submission in the dashboard API", msgs.status === 200 && (msgs.json?.submissions ?? msgs.json?.messages ?? []).length >= 1,
    String(msgs.status));

  // Restore settings + leave no e2e sites behind.
  const back = await patchSettings(admin, { smtpHost: null, smtpPort: null, smtpUser: null, smtpPass: null, smtpFrom: null, smtpSecure: true });
  check("SMTP settings restored", back === 200);
  await owner("POST", `/api/sites/${siteId}/publish`, { publish: false });
  await owner("DELETE", `/api/sites/${siteId}`);

  console.log(`\n${failed === 0 ? "ALL PASS" : `${failed} FAILURE(S)`}`);
  await pdb.$disconnect();
  process.exit(failed === 0 ? 0 : 1);
}

main().catch(async (e) => {
  console.error("E2E crashed:", e);
  if (pdb) await pdb.$disconnect().catch(() => {});
  process.exit(1);
});
