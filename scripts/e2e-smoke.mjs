// End-to-end HTTP smoke for the Phase 0 chunk (PG + versioning):
// register → wizard plan → wait → build → chat → apply → versions → restore,
// plus the upload pipeline and Persian slug support.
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
  return { status: res.status, json, res };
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

  // Static/react engines auto-enqueue a REVISION rebuild on apply (the served
  // bundle must materialize the edit). Wait for it — restore/chat would
  // otherwise legitimately refuse with BUILD_IN_PROGRESS.
  for (let i = 0; i < 90; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const j = await api("GET", `/api/sites/${siteId}/job`);
    const job = j.json?.job;
    if (job?.type === "REVISION" && (job.status === "DONE" || job.status === "FAILED")) break;
  }

  // 7) Version ledger. The build lands as REBUILD on the plan draft (v1
  // BUILD, v2 REBUILD), the chat apply is v3, and applyChangePlan's
  // auto-enqueued REVISION rebuild materializes the edit as v4 (static
  // engines serve the bundle — the rewrite must be built to be visible).
  const versions = await api("GET", `/api/sites/${siteId}/versions`);
  const vs = versions.json?.versions ?? [];
  const sources = vs.map((v) => v.source).join(",");
  check("versions list CHAT_APPLY,REBUILD,REBUILD,BUILD", sources === "REBUILD,CHAT_APPLY,REBUILD,BUILD", sources);
  check("current = highest version", versions.json?.currentVersionNo === vs[0]?.versionNo);

  // 8) Restore to v1 (pre-chat state) — appends MANUAL v5.
  const restore = await api("POST", `/api/sites/${siteId}/versions/1/restore`);
  check("restore v1 appends MANUAL v5", restore.status === 200 && restore.json?.versionNo === 5 && restore.json?.restoredFrom === 1,
    JSON.stringify(restore.json?.error ?? ""));

  // 9) The chat edit (v3) is still recoverable — restoring it appends v6.
  const restore2 = await api("POST", `/api/sites/${siteId}/versions/3/restore`);
  check("chat edit recoverable → v6", restore2.status === 200 && restore2.json?.versionNo === 6,
    JSON.stringify(restore2.json?.error ?? ""));

  const after = await api("GET", `/api/sites/${siteId}/versions`);
  check("after restores: 6 versions, current v6", after.json?.currentVersionNo === 6 && (after.json?.versions?.length ?? 0) === 6,
    JSON.stringify((after.json?.versions ?? []).map((v) => v.versionNo + ":" + v.source)));

  // 9) Unauthenticated access to the ledger must be rejected
  const savedCookie = cookie;
  cookie = "";
  const anon = await api("GET", `/api/sites/${siteId}/versions`);
  check("anon versions list → 401", anon.status === 401, String(anon.status));
  cookie = savedCookie;

  // ---------- Upload pipeline (Phase 0) ----------
  // Minimal valid 1x1 PNG (8-byte signature + IHDR + IDAT + IEND, checksums
  // are irrelevant for storage, but keep the magic bytes honest).
  const png = Buffer.from(
    "89504e470d0a1a0a0000000d494844520000000100000001080600000" +
      "01f15c4890000000a49444154789c6360000002000148afa2740000000049454e44ae426082",
    "hex"
  );
  const upForm = new FormData();
  upForm.append("file", new Blob([png], { type: "image/png" }), "logo.png");
  const upRes = await fetch(`${BASE}/api/uploads`, {
    method: "POST",
    headers: cookie ? { Cookie: cookie } : {},
    body: upForm,
  });
  const upJson = await upRes.json().catch(() => ({}));
  check("upload png → 200", upRes.status === 200 && !!upJson?.upload?.id, JSON.stringify(upJson?.error ?? upJson));
  const uploadId = upJson?.upload?.id;

  const servedRes = await fetch(`${BASE}/api/uploads/${uploadId}`, {
    headers: cookie ? { Cookie: cookie } : {},
  });
  const servedBytes = Buffer.from(await servedRes.arrayBuffer());
  check(
    "uploaded file served back byte-identical",
    servedRes.status === 200 && servedBytes.equals(png) && servedRes.headers.get("content-type") === "image/png",
    `${servedRes.status} ${servedBytes.length}b`
  );

  const badForm = new FormData();
  badForm.append("file", new Blob([Buffer.from("<script/>")], { type: "text/html" }), "x.html");
  const badRes = await fetch(`${BASE}/api/uploads`, {
    method: "POST",
    headers: cookie ? { Cookie: cookie } : {},
    body: badForm,
  });
  check("html upload rejected → 415", badRes.status === 415, String(badRes.status));

  // Cleanup: delete the smoke site (versions cascade)
  const del = await api("DELETE", `/api/sites/${siteId}`);
  check("site deleted", del.status === 200);

  const delUp = await api("DELETE", `/api/uploads?id=${uploadId}`);
  check("upload deleted", delUp.status === 200);
  const gone = await api("GET", `/api/uploads/${uploadId}`);
  check("deleted upload → 404", gone.status === 404, String(gone.status));

  // ---------- Persian slugs (Phase 0) ----------
  // A Persian site name must produce a real Persian slug (not "page"), and
  // the preview URL for it must render.
  const wFa = await api("POST", "/api/wizard/plan", {
    intake: {
      siteName: "کافه آزمایشی",
      businessType: "cafe",
      description: "تست اسلاگ فارسی",
      audience: "مخاطب فارسی‌زبان",
      pages: ["خانه", "درباره ما"],
      contentLocales: ["fa"],
      domainMode: "SUBDOMAIN",
      theme: "dark",
    },
  });
  check("persian wizard plan accepted", wFa.status === 200 && !!wFa.json?.siteId, JSON.stringify(wFa.json?.error ?? ""));
  const faSiteId = wFa.json?.siteId;
  const faPlanJob = await waitJob(`/api/sites/${faSiteId}/plan-job`);
  check("persian plan job DONE", faPlanJob.status === "DONE");

  const faSite = await api("GET", `/api/sites/${faSiteId}`);
  const faSlug = faSite.json?.site?.slug ?? "";
  const hasPersian = /[\u0600-\u06FF]/.test(faSlug);
  check("persian site slug kept (not 'page')", hasPersian && faSlug !== "page", faSlug);
  check("site GET exposes ownerId", !!faSite.json?.site?.ownerId, faSite.json?.site?.ownerId);

  const preview = await fetch(
    `${BASE}/preview/${encodeURIComponent(faSite.json.site.ownerId)}/${encodeURIComponent(faSlug)}`,
    { headers: cookie ? { Cookie: cookie } : {} }
  );
  check("persian preview URL renders → 200", preview.status === 200, String(preview.status));

  const faDel = await api("DELETE", `/api/sites/${faSiteId}`);
  check("persian site deleted", faDel.status === 200);

  // ---------- URL-based locales (0.19.0) ----------
  // Bare "/" resolves the language: cookie → Accept-Language → Setting default.
  const root = await fetch(`${BASE}/`, { redirect: "manual" });
  const rootLoc = root.headers.get("location") ?? "";
  check("root redirects (307) to a locale", root.status === 307 && /^\/(en|fa)/.test(rootLoc),
    `${root.status} → ${rootLoc}`);
  check("root honors accept-language", await (async () => {
    const r = await fetch(`${BASE}/`, { redirect: "manual", headers: { "Accept-Language": "fa-IR,fa;q=0.9" } });
    const loc = r.headers.get("location") ?? "";
    return r.status === 307 && loc.startsWith("/fa");
  })());

  // Legacy unprefixed public URLs → permanent redirect to the default locale.
  const legacy = await fetch(`${BASE}/showcase`, { redirect: "manual" });
  const legacyLoc = legacy.headers.get("location") ?? "";
  check("legacy /showcase 308s to /{default}/showcase",
    (legacy.status === 301 || legacy.status === 308) && /^\/(en|fa)\/showcase$/.test(legacyLoc),
    `${legacy.status} → ${legacyLoc}`);

  // Locale-prefixed page renders with the right <html lang/dir> + hreflang.
  const faPage = await fetch(`${BASE}/fa/showcase`);
  const faHtml = await faPage.text().catch(() => "");
  check("prefixed /fa/showcase renders → 200", faPage.status === 200, String(faPage.status));
  check("/fa/showcase html lang=fa dir=rtl", /<html[^>]+lang="fa"[^>]*dir="rtl"|<html[^>]+dir="rtl"[^>]*lang="fa"/.test(faHtml));
  // React 19 renders the attribute camelCase (hrefLang=…); HTML attribute
  // names are case-insensitive, so both spellings are SEO-valid.
  check("/fa/showcase advertises hreflang alternates",
    /hreflang="en"/i.test(faHtml) && /hreflang="fa"/i.test(faHtml) && /hreflang="x-default"/i.test(faHtml));

  // 0.19.1→0.20.0 showcase bilingual completeness: every Factory demo is
  // BUILT in BOTH languages (native tree + alt tree under /demos/<lang>/),
  // so the grid shows ALL of them on BOTH locales — with locale-resolved
  // intro copy, locale-resolved screenshot covers (alt-* webp on the
  // opposite locale) and the bilingual chip. Zero pre-Factory placeholder
  // rows ("Coming soon", imageless, single-language). Card-count
  // expectations derive from content/showcase JSONs so future Factory waves
  // keep the smoke test truthful without edits here.
  const enShow = await fetch(`${BASE}/en/showcase`);
  const enShowHtml = await enShow.text().catch(() => "");
  check("prefixed /en/showcase renders → 200", enShow.status === 200, String(enShow.status));
  const { existsSync, readdirSync, readFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const contentDir = join(process.cwd(), "content", "showcase");
  const langCount = { fa: 0, en: 0 };
  const idsByLang = { fa: [], en: [] };
  if (existsSync(contentDir)) {
    for (const f of readdirSync(contentDir)) {
      if (!f.endsWith(".json")) continue;
      try {
        const d = JSON.parse(readFileSync(join(contentDir, f), "utf8"));
        const lang = d.lang === "en" ? "en" : "fa";
        langCount[lang] += 1;
        idsByLang[lang].push(d.id);
      } catch { /* bad JSON — the unit tests catch it */ }
    }
  }
  const factoryCount = langCount.fa + langCount.en;
  const faCards = (faHtml.match(/href="\/fa\/showcase\/[a-z0-9-]+"/g) ?? []).length;
  const enCards = (enShowHtml.match(/href="\/en\/showcase\/[a-z0-9-]+"/g) ?? []).length;
  check("/fa/showcase shows ALL bilingual demos", faCards === factoryCount, `${faCards}/${factoryCount}`);
  check("/en/showcase shows ALL bilingual demos", enCards === factoryCount, `${enCards}/${factoryCount}`);
  check("/fa/showcase lists the former en-only demos too (bilingual 0.20.0)",
    idsByLang.en.every((id) => faHtml.includes(`href="/fa/showcase/${id}"`)),
    idsByLang.en.join(","));
  check("/en/showcase lists the former fa-only demos too (bilingual 0.20.0)",
    idsByLang.fa.every((id) => enShowHtml.includes(`href="/en/showcase/${id}"`)),
    `${idsByLang.fa.length} fa demos`);
  // Opposite-locale cards resolve to the alt-tree screenshot covers and the
  // bilingual chip — a fa demo on /en/showcase must never show its Persian
  // cover or a single-language badge.
  check("/en/showcase uses alt-tree covers for fa demos",
    enShowHtml.includes("/showcase/reshteh-conf/alt-home-desktop.webp"), "alt-home-desktop cover");
  check("/fa/showcase uses alt-tree covers for en demos",
    faHtml.includes("/showcase/lissan-ai/alt-home-desktop.webp"), "alt-home-desktop cover");
  check("/en/showcase advertises the bilingual chip", enShowHtml.includes("FA + EN") && enShowHtml.includes("bilingual demo"));
  check("/fa/showcase advertises the bilingual chip", faHtml.includes("FA + EN") && faHtml.includes("دموی دوزبانه"));
  check("legacy placeholder rows removed from the grid",
    !faHtml.includes("Nova Analytics") && !faHtml.includes("Ember Coffee") &&
    !enShowHtml.includes("Nova Analytics") && !enShowHtml.includes("Ember Coffee"));
  check("internal wizard templates (tpl-*) hidden from the public grid",
    !faHtml.includes("قالب رستوران") && !faHtml.includes("قالب املاک") &&
    !enShowHtml.includes("Clinic template") && !enShowHtml.includes("Store template"));
  check("no imageless 'Coming soon' cards remain on /fa/showcase", !faHtml.includes("به‌زودی"));
  check("/fa/showcase shows Persian brand copy (استودیو معماری نُه)", faHtml.includes("استودیو معماری نُه"));
  check("/en/showcase shows English brand copy (Noor Atelier)", enShowHtml.includes("Noor Atelier"));
  check("/en/showcase card titles are latin for fa brands (Sarmaye-negar)", enShowHtml.includes("Sarmaye-negar"));

  const enPage = await fetch(`${BASE}/en/pricing`);
  const enHtml = await enPage.text().catch(() => "");
  check("prefixed /en/pricing renders → 200", enPage.status === 200, String(enPage.status));
  check("/en/pricing canonical points at /en/pricing",
    enHtml.includes('rel="canonical"') && /href="[^"]*\/en\/pricing"/.test(enHtml));

  // Prefixed app areas bounce back to the clean path (307).
  const prefixedDash = await fetch(`${BASE}/fa/dashboard`, { redirect: "manual" });
  check("prefixed /fa/dashboard bounces to /dashboard",
    prefixedDash.status === 307 && (prefixedDash.headers.get("location") ?? "").endsWith("/dashboard"),
    `${prefixedDash.status} → ${prefixedDash.headers.get("location")}`);

  console.log(failed === 0 ? "\nE2E smoke: all checks passed." : `\n${failed} check(s) FAILED`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
