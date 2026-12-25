// End-to-end HTTP smoke for ENGINE-PIVOT P2 (static engine):
//   A. plan → blueprint engine=static, build runs the agent-written-HTML
//      pipeline (phases analyze→design→pages→sanitize→assemble) and commits a
//      SiteBundle (Site.bundleJson + SiteVersion.bundle, append-only ledger)
//   B. deterministic mock bundle quality: RTL documents, styles.css/app.js in
//      the manifest, sanitized content (no external scripts/links)
//   C. preview from bundle: /preview/{owner}/{slug}/[page] renders the
//      extracted HTML, unknown page → 404
//   D. publish → public path mode serves the bundle with platform chrome
//   E. rollback: restoring the pre-bundle version clears the served bundle and
//      re-restoring the bundle version brings it back (ledger round-trip)
//
// Run with the app up (inline worker, mock AI, seeded admin):
//   npm run smoke:static
//   npx tsx scripts/e2e-static-engine.mjs [baseUrl]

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
  const email = `e2estatic-${stamp}-${name}@siteforge.dev`;
  const u = await pdb.user.create({
    data: { email, passwordHash: bcrypt.hashSync("Test1234!x", 10), name: `E2E Static ${name}`, role: "USER" },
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
    const isForm = typeof FormData !== "undefined" && body instanceof FormData;
    const res = await fetch(BASE + path, {
      method,
      headers: {
        ...((body !== undefined && !isForm) ? { "Content-Type": "application/json" } : {}),
        Cookie: `sf_session=${token}`,
        ...headers,
      },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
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

async function main() {
  ensureDatabaseUrl();
  const { PrismaClient } = await import("../src/generated/prisma/client");
  const { PrismaPg } = await import("@prisma/adapter-pg");
  pdb = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

  const owner = await seedUserContext("owner");

  // ---------- U. wizard brief uploads (/api/uploads) ----------
  // The wizard posts brief reference files BEFORE the site exists; the route
  // was historically missing (404 → generic "Something went wrong"), so this
  // section locks the contract: POST allowlisted, DELETE owned, reject bad
  // mime with the coded error the client translates.
  {
    const good = new File(["Brief notes: seasonal menu, local suppliers."], "brief.txt", { type: "text/plain" });
    const formOk = new FormData();
    formOk.append("file", good);
    const up = await owner("POST", "/api/uploads", formOk);
    check("upload txt → 200 + upload payload", up.status === 200 && typeof up.json?.upload?.id === "string" && up.json.upload.filename === "brief.txt",
      JSON.stringify(up.json?.error ?? up.json?.upload?.filename ?? up.status));
    check("upload size recorded", typeof up.json?.upload?.size === "number" && up.json.upload.size > 0, String(up.json?.upload?.size));

    const bad = new File(["MZ"], "tool.exe", { type: "application/octet-stream" });
    const formBad = new FormData();
    formBad.append("file", bad);
    const rejected = await owner("POST", "/api/uploads", formBad);
    check("upload exe → 415 UPLOAD_TYPE_NOT_ALLOWED", rejected.status === 415 && rejected.json?.code === "UPLOAD_TYPE_NOT_ALLOWED",
      JSON.stringify(rejected.json ?? rejected.status));

    const del = await owner("DELETE", `/api/uploads?id=${up.json?.upload?.id ?? "nope"}`);
    check("delete own upload → 200", del.status === 200 && del.json?.removed === true, JSON.stringify(del.json ?? del.status));
    const delAgain = await owner("DELETE", `/api/uploads?id=${up.json?.upload?.id ?? "nope"}`);
    check("delete missing upload → 404", delAgain.status === 404, String(delAgain.status));
  }

  // ---------- A. plan + static build ----------
  const w = await owner("POST", "/api/wizard/plan", {
    intake: {
      siteName: `StaticCafe ${stamp}`,
      businessType: "cafe",
      description: "کافه‌ای برای تست موتور استاتیک فاز P2",
      audience: "مشتریان کافه",
      pages: ["home", "menu", "contact"],
      contentLocales: ["fa"],
      domainMode: "SUBDOMAIN",
      theme: "dark",
    },
  });
  if (w.status !== 200 || !w.json?.siteId) throw new Error(`wizard failed: ${JSON.stringify(w.json?.error ?? w.status)}`);
  const siteId = w.json.siteId;
  const planJob = await waitJob(owner, `/api/sites/${siteId}/plan-job`);
  check("plan DONE", planJob.status === "DONE", planJob.status);

  const siteRow0 = await pdb.site.findUnique({ where: { id: siteId }, select: { blueprintJson: true, ownerId: true, slug: true } });
  const bp = siteRow0?.blueprintJson ?? {};
  check("blueprint stored with engine=static", bp.engine === "static", String(bp.engine));
  check("blueprint has tokens + pages + brief", Array.isArray(bp.pages) && bp.pages.length >= 3 && !!bp.tokens && typeof bp.brief === "string",
    `${bp.pages?.length ?? 0} pages`);
  check("blueprint declares widget slots (P3)", Array.isArray(bp.widgets) && bp.widgets.length >= 1,
    `${bp.widgets?.length ?? 0} widgets: ${(bp.widgets ?? []).map((w) => w.widget).join(",")}`);
  const contactWidget = (bp.widgets ?? []).find((w) => w.widget === "contact-form");
  check("contact-form slot declared on the contact page", !!contactWidget && contactWidget.pagePath === "contact",
    contactWidget ? contactWidget.id : "missing");

  const b = await owner("POST", `/api/sites/${siteId}/build`);
  check("build enqueued", b.status === 200, JSON.stringify(b.json?.error ?? ""));
  const buildJob = await waitJob(owner, `/api/sites/${siteId}/job`);
  check("static build DONE", buildJob.status === "DONE", buildJob.status);
  check("pipeline phases are the static ones", ["design", "pages", "sanitize", "assemble"].every((k) => (buildJob.phases ?? []).some((p) => p.key === k)),
    JSON.stringify((buildJob.phases ?? []).map((p) => p.key)));
  check("result records engine=static + files", buildJob?.result?.engine === "static" && buildJob?.result?.files >= 4,
    JSON.stringify(buildJob?.result ?? null));

  // ---------- B. bundle content quality ----------
  const siteRow = await pdb.site.findUnique({ where: { id: siteId }, select: { bundleJson: true } });
  const bundle = siteRow?.bundleJson;
  check("Site.bundleJson is a valid static bundle", bundle?.bundleVersion === 1 && bundle.engine === "static", String(bundle?.engine));
  check("manifest has pages + styles + app.js",
    bundle?.files?.some((f) => f.path === "pages/home.html") &&
    bundle?.files?.some((f) => f.path === "assets/styles.css") &&
    bundle?.files?.some((f) => f.path === "assets/app.js"),
    JSON.stringify(bundle?.files?.map((f) => f.path) ?? []));
  const homeFile = bundle?.files?.find((f) => f.path === "pages/home.html");
  check("home document is RTL Persian with brand content", typeof homeFile?.content === "string" && homeFile.content.includes('dir="rtl"'),
    String(homeFile?.content?.length ?? 0));
  const externalHit = (bundle?.files ?? []).some(
    (f) => /<script[^>]+src=["']https?:/i.test(f.content) || /<link[^>]+href=["']https?:/i.test(f.content)
  );
  check("bundle contains no external script/link refs", !externalHit, externalHit ? "external ref found" : "clean");

  // Version ledger: v1 = plan (no bundle), v2 = static build (bundle).
  const vl = await owner("GET", `/api/sites/${siteId}/versions`);
  const versions = vl.json?.versions ?? [];
  check("version ledger has plan + build versions", versions.length >= 2, `${versions.length} versions`);
  const bundleVersionNo = versions[0]?.versionNo;
  const preBundleVersionNo = versions[versions.length - 1]?.versionNo;
  const bundleVerDetail = await owner("GET", `/api/sites/${siteId}/versions/${bundleVersionNo}`);
  check("bundle snapshot stored on the version row", !!bundleVerDetail.json?.bundle?.files?.length,
    `${bundleVerDetail.json?.bundle?.files?.length ?? 0} files`);
  const preVerDetail = await owner("GET", `/api/sites/${siteId}/versions/${preBundleVersionNo}`);
  check("pre-pivot version carries no bundle", !preVerDetail.json?.bundle?.files?.length, "no bundle");

  // ---------- C. preview from bundle ----------
  const { ownerId, slug } = siteRow0;
  const homePreview = await owner("GET", `/preview/${ownerId}/${slug}/home`);
  check("preview renders the bundle HTML", homePreview.status === 200 && homePreview.text.includes("sf-nav"),
    String(homePreview.status));
  const menuPreview = await owner("GET", `/preview/${ownerId}/${slug}/menu`);
  check("second page renders from the bundle", menuPreview.status === 200 && menuPreview.text.includes("sf-body"),
    String(menuPreview.status));
  const missingPreview = await owner("GET", `/preview/${ownerId}/${slug}/nope`);
  check("unknown page slug 404s", missingPreview.status === 404, String(missingPreview.status));

  // ---------- D. publish → public serving ----------
  const pub = await owner("POST", `/api/sites/${siteId}/publish`, { publish: true });
  check("publish accepted (READY site)", pub.status === 200 && pub.json?.site?.published === true,
    JSON.stringify(pub.json?.error ?? pub.json?.site?.published));
  const after = await pdb.site.findUnique({ where: { id: siteId }, select: { publicSlug: true } });
  const publicHome = await fetch(`${BASE}/s/${after.publicSlug}`, { redirect: "manual" });
  const publicText = await publicHome.text();
  check("public path mode serves the bundle", publicHome.status === 200 && publicText.includes("sf-nav"), String(publicHome.status));
  check("public bundle keeps platform chrome (track beacon)", publicText.includes("track"), "TrackView present");
  const publicMissing = await fetch(`${BASE}/s/${after.publicSlug}/nope`, { redirect: "manual" });
  check("public unknown page 404s", publicMissing.status === 404, String(publicMissing.status));
  // internal links rewritten to the public prefix
  check("internal links rewritten to /s/{publicSlug}", publicText.includes(`/s/${after.publicSlug}/contact`), "contact link");

  // ---------- D2. widget injection + form endpoints (P3) ----------
  const contactFile = bundle?.files?.find((f) => f.path === "pages/contact.html");
  check("bundle carries EMPTY widget slots (agent does not reimplement)",
    !!contactFile?.content?.includes('data-sf-widget="contact-form"') && !contactFile?.content?.includes("sfw-cf"),
    contactWidget ? contactWidget.id : "no contact widget");
  const publicContact = await fetch(`${BASE}/s/${after.publicSlug}/contact`);
  const contactText = await publicContact.text();
  check("public contact page has the INJECTED working widget", publicContact.status === 200 && contactText.includes("sfw-cf"),
    String(publicContact.status));
  check("public widget posts to /api/public/contact with the site publicSlug",
    contactText.includes("/api/public/contact") && contactText.includes(`publicSlug: "${after.publicSlug}"`),
    "serve-time injection");
  const contactPost = await fetch(`${BASE}/api/public/contact`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicSlug: after.publicSlug, pageSlug: "contact", name: "E2E Widget", email: "widget@example.com", message: "P3 widget form submission", hp: "" }),
  });
  check("contact submission accepted (204)", contactPost.status === 204, String(contactPost.status));
  const savedSubmission = await pdb.formSubmission.findFirst({ where: { siteId, name: "E2E Widget" }, orderBy: { createdAt: "desc" } });
  check("submission landed in FormSubmission (dashboard data)", !!savedSubmission && savedSubmission.message.includes("P3 widget"),
    savedSubmission ? "stored" : "missing");
  const nlPost = await fetch(`${BASE}/api/public/newsletter`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicSlug: after.publicSlug, pageSlug: "contact", email: "widget@example.com", hp: "" }),
  });
  check("newsletter endpoint accepted (204)", nlPost.status === 204, String(nlPost.status));
  const subscriber = await pdb.newsletterSubscriber.findUnique({
    where: { siteId_email: { siteId, email: "widget@example.com" } },
  });
  check("newsletter subscriber stored", !!subscriber, subscriber ? subscriber.email : "missing");
  const honeypotPost = await fetch(`${BASE}/api/public/newsletter`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicSlug: after.publicSlug, email: "bot@example.com", hp: "spam" }),
  });
  const botStored = await pdb.newsletterSubscriber.findUnique({ where: { siteId_email: { siteId, email: "bot@example.com" } } });
  check("honeypot silently drops bots (204, nothing stored)", honeypotPost.status === 204 && !botStored, "silent 204");
  const msgApi = await owner("GET", `/api/sites/${siteId}/messages`);
  check("owner inbox API lists the widget submission", msgApi.status === 200 && (msgApi.json?.submissions ?? []).some((s) => s.name === "E2E Widget"),
    `${msgApi.json?.submissions?.length ?? 0} submissions`);
  const subApi = await owner("GET", `/api/sites/${siteId}/subscribers`);
  check("owner subscribers API lists the subscription", subApi.status === 200 && (subApi.json?.subscribers ?? []).some((s) => s.email === "widget@example.com"),
    `${subApi.json?.subscribers?.length ?? 0} subscribers`);
  const previewContact = await owner("GET", `/preview/${ownerId}/${slug}/contact`);
  check("preview renders the widget DISABLED (no live form)", previewContact.status === 200 && previewContact.text.includes("sfw-cf") && !previewContact.text.includes("/api/public/contact"),
    previewContact.status === 200 ? "preview mode" : String(previewContact.status));

  // ---------- E. rollback round-trip ----------
  const restorePre = await owner("POST", `/api/sites/${siteId}/versions/${preBundleVersionNo}/restore`);
  check("restore to pre-bundle version works", restorePre.status === 200, JSON.stringify(restorePre.json?.error ?? restorePre.status));
  const afterRestore = await pdb.site.findUnique({ where: { id: siteId }, select: { bundleJson: true } });
  check("bundle cleared after rollback", !afterRestore?.bundleJson?.files?.length, "no bundle");
  const specPreview = await owner("GET", `/preview/${ownerId}/${slug}/home`);
  check("preview falls back to the spec renderer after rollback", specPreview.status === 200 && !specPreview.text.includes("sf-nav"),
    String(specPreview.status));

  const restoreBundle = await owner("POST", `/api/sites/${siteId}/versions/${bundleVersionNo}/restore`);
  check("re-restore of the bundle version works", restoreBundle.status === 200, String(restoreBundle.status));
  const afterRestore2 = await pdb.site.findUnique({ where: { id: siteId }, select: { bundleJson: true } });
  check("bundle is live again", !!afterRestore2?.bundleJson?.files?.length, "bundle back");
  const replayPreview = await owner("GET", `/preview/${ownerId}/${slug}/home`);
  check("preview serves the bundle again", replayPreview.status === 200 && replayPreview.text.includes("sf-nav"),
    String(replayPreview.status));

  console.log(failed === 0 ? "\nALL PASS" : `\n${failed} CHECK(S) FAILED`);
  process.exit(failed === 0 ? 0 : 1);
}

let pdb;
main().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
