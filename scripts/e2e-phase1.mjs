// End-to-end HTTP smoke for the Phase 1 chunk (generation quality):
// S1 multi-page coverage + per-page SEO meta + no silent slug fallback,
// S2 content-aware chat cycle, design-token/variant diversity, Persian pages.
// Run with the dev server up:  node scripts/e2e-phase1.mjs [baseUrl]
//
// Uses the deterministic mock generators (no real AI key needed).

import process from "node:process";

const BASE = process.argv[2] ?? "http://127.0.0.1:3000";
const stamp = Date.now();
const email = `e2e1-${stamp}@siteforge.dev`;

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

/** Design identity of a rendered preview page: the runtime shell's motion
 *  class + the inline theme variables on the wrapper div. The engine pivot
 *  removed the old per-build stylesheet — the shell carries the tokens now. */
function shellFingerprint(html) {
  const motion = (html.match(/sf-motion-(none|subtle|expressive)/) ?? ["", ""])[1];
  const style = (html.match(/style="([^"]*--sf-[^"]*)"/) ?? ["", ""])[1];
  const val = (name) => (style.match(new RegExp(`${name}\\s*:\\s*([^;"]+)`)) ?? ["", ""])[1];
  return [motion, val("--sf-primary"), val("--sf-bg"), val("--sf-radius"), val("--sf-pad-y")].join("|");
}

async function previewHtml(ownerId, slug, page = "") {
  const suffix = page ? `/${encodeURIComponent(page)}` : "";
  const res = await fetch(
    `${BASE}/preview/${encodeURIComponent(ownerId)}/${encodeURIComponent(slug)}${suffix}`,
    { headers: cookie ? { Cookie: cookie } : {} }
  );
  const html = await res.text().catch(() => "");
  return { status: res.status, html };
}

async function main() {
  // ---------- Site A: EN cafe with 5 pages incl. a Persian custom page ----------
  const reg = await api("POST", "/api/auth/register", { email, password: "Test1234!x", name: "E2E Phase1" });
  check("register works", reg.status === 200 || reg.status === 201, String(reg.status));

  const pagesA = ["home", "about", "contact", "gallery", "تاریخچه ما"];
  const w = await api("POST", "/api/wizard/plan", {
    intake: {
      siteName: "Phase One Cafe",
      businessType: "cafe",
      description: "Phase one S1/S2 verification site",
      audience: "curious visitors",
      pages: pagesA,
      contentLocales: ["en"],
      domainMode: "SUBDOMAIN",
      theme: "dark",
    },
  });
  check("wizard creates site + plan job", w.status === 200 && !!w.json?.siteId, JSON.stringify(w.json?.error ?? ""));
  const siteId = w.json.siteId;

  const planJob = await waitJob(`/api/sites/${siteId}/plan-job`);
  check("plan job DONE", planJob.status === "DONE");
  // S1: exactly the confirmed pages, no coverage repairs needed.
  check("S1: plan covers exactly N confirmed pages", planJob.result?.pages === pagesA.length,
    `pages=${planJob.result?.pages} confirmed=${pagesA.length}`);
  check("S1: no missing pages repaired", Array.isArray(planJob.result?.coverageRepaired) && planJob.result.coverageRepaired.length === 0,
    JSON.stringify(planJob.result?.coverageRepaired));

  const b = await api("POST", `/api/sites/${siteId}/build`);
  check("build enqueued", b.status === 200, JSON.stringify(b.json?.error ?? ""));
  const buildJob = await waitJob(`/api/sites/${siteId}/job`);
  check("build job DONE", buildJob.status === "DONE");

  // ---------- S1: per-page routes, SEO meta, nav completeness, 404 honesty ----------
  const site = await api("GET", `/api/sites/${siteId}`);
  const ownerId = site.json?.site?.ownerId;
  const siteSlug = site.json?.site?.slug;
  check("site exposes ownerId+slug", !!ownerId && !!siteSlug);

  const home = await previewHtml(ownerId, siteSlug);
  check("S1: home renders → 200", home.status === 200, String(home.status));
  check("S1: per-page <title> carries brand", /<title>[^<]*Phase One Cafe[^<]*<\/title>/.test(home.html),
    (home.html.match(/<title>([^<]*)<\/title>/) ?? [, "MISSING"])[1]);
  check("S1: OG meta rendered", /property="og:title"/.test(home.html) && /property="og:description"/.test(home.html));
  {
    // TEMP DEBUG (pre-existing S1 token failure): dump what the preview
    // actually serves so the missing-tokens cause is visible in CI logs.
    const styleTags = (home.html.match(/<style/g) ?? []).length;
    const linkTags = (home.html.match(/<link/g) ?? []).length;
    const head = (home.html.match(/<head>[\s\S]*?<\/head>/i) ?? ["<head>MISSING</head>"])[0];
    console.log(`E2E-DEBUG home.html length=${home.html.length} <style>=${styleTags} <link>=${linkTags}`);
    console.log(`E2E-DEBUG head[0..900]=${head.slice(0, 900).replace(/\s+/g, " ")}`);
    const blocks = [...home.html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
    for (let i = 0; i < blocks.length; i++) {
      console.log(`E2E-DEBUG style[${i}] len=${blocks[i].length} head=${blocks[i].slice(0, 300).replace(/\s+/g, " ")}`);
    }
    const motion = (home.html.match(/sf-motion-(none|subtle|expressive)/) ?? ["", ""])[1];
    check("S1: design motion applied (sf-motion-* class on the runtime shell)", ["none", "subtle", "expressive"].includes(motion), motion);
    globalThis.__shellA = shellFingerprint(home.html);
  }
  check("S1: nav lists ALL confirmed pages", 
    ["About", "Contact", "Gallery", "تاریخچه ما"].every((label) => home.html.includes(label)),
    "About/Contact/Gallery/تاریخچه ما");

  const hist = await previewHtml(ownerId, siteSlug, "تاریخچه-ما");
  check("S1: Persian custom page has its OWN route → 200", hist.status === 200, String(hist.status));
  check("S1: Persian page has its OWN title (not home's)", (hist.html.match(/<title>([^<]*)<\/title>/) ?? [, ""])[1] !== (home.html.match(/<title>([^<]*)<\/title>/) ?? [, ""])[1]);

  const ghost = await previewHtml(ownerId, siteSlug, "does-not-exist");
  check("S1: unknown slug → 404 (no silent first-page fallback)", ghost.status === 404, String(ghost.status));

  // ---------- S2: content-aware chat cycle ----------
  const chat = await api("POST", `/api/sites/${siteId}/chat`, { message: "make the about text more professional" });
  check("S2: chat creates plan", chat.status === 200 && !!chat.json?.plan?.id, JSON.stringify(chat.json?.error ?? ""));
  const plan1 = chat.json?.plan;
  const rewriteOp = (plan1?.ops ?? []).find((o) => o.type === "rewriteSectionText");
  check("S2: rewrite op carries a REAL sectionId", !!rewriteOp?.params?.sectionId, rewriteOp?.params?.sectionId);
  check("S2: rewrite op carries a body derived from current text", Array.isArray(rewriteOp?.params?.body) && rewriteOp.params.body.length > 0,
    `${rewriteOp?.params?.body?.length ?? 0} paragraphs`);

  const apply = await api("POST", `/api/sites/${siteId}/plans/${plan1.id}/apply`);
  check("S2: apply works with transparent op report", apply.status === 200 && typeof apply.json?.opsApplied === "number" && Array.isArray(apply.json?.opsRejected),
    JSON.stringify(apply.json?.error ?? ""));
  check("S2: rewrite op applied", (apply.json?.opsApplied ?? 0) >= 1, `applied=${apply.json?.opsApplied}`);

  // Static/react engines serve the BUNDLE: applyChangePlan auto-enqueues a
  // REVISION rebuild to materialize the rewrite. Wait for it (mock builds
  // take seconds; the wait doubles as a regression guard for the auto-rebuild).
  let rebuildDone = false;
  for (let i = 0; i < 90; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const j = await api("GET", `/api/sites/${siteId}/job`);
    const job = j.json?.job;
    // The auto-enqueued job is type REVISION — wait for IT (the earlier
    // BUILD job is already DONE, so status alone would pass vacuously).
    if (job?.type === "REVISION" && (job.status === "DONE" || job.status === "FAILED")) {
      rebuildDone = job.status === "DONE";
      break;
    }
  }
  check("S2: auto-rebuild materialized the chat edit", rebuildDone);

  const afterApply = await previewHtml(ownerId, siteSlug, "about");
  // The deterministic professionalizer appends a brand-tied closing sentence —
  // its presence in the rendered page proves the applied rewrite is live.
  check("S2: applied rewrite visible in preview", afterApply.status === 200 && /takes this seriously in every detail/.test(afterApply.html),
    String(afterApply.status));

  const versions = await api("GET", `/api/sites/${siteId}/versions`);
  const sources = (versions.json?.versions ?? []).map((v) => v.source);
  check("S2: CHAT_APPLY version appended", sources.includes("CHAT_APPLY"), sources.join(","));

  // Follow-up message — the chat must know the prior turn (S2 context).
  const chat2 = await api("POST", `/api/sites/${siteId}/chat`, { message: "make it shorter" });
  check("S2: follow-up message produces a plan (conversation context accepted)", chat2.status === 200 && !!chat2.json?.plan?.id,
    JSON.stringify(chat2.json?.error ?? ""));
  await api("POST", `/api/sites/${siteId}/plans/${chat2.json?.plan?.id}/discard`);

  // ---------- cleanup site A BEFORE site B (Free plan: sitesLimit = 1) ----------
  const del = await api("DELETE", `/api/sites/${siteId}`);
  check("site A deleted", del.status === 200);

  // ---------- Design diversity: site B must differ visually from site A ----------
  const wB = await api("POST", "/api/wizard/plan", {
    intake: {
      siteName: "Nova Pixel Studio",
      businessType: "agency",
      description: "Design with intention",
      audience: "founders",
      pages: ["home", "about", "contact"],
      contentLocales: ["en"],
      domainMode: "SUBDOMAIN",
      theme: "light",
    },
  });
  check("site B wizard accepted", wB.status === 200 && !!wB.json?.siteId, JSON.stringify(wB.json?.error ?? ""));
  const siteB = wB.json?.siteId;
  const planJobB = await waitJob(`/api/sites/${siteB}/plan-job`);
  check("site B plan DONE", planJobB.status === "DONE");
  await api("POST", `/api/sites/${siteB}/build`);
  await waitJob(`/api/sites/${siteB}/job`);

  const siteBInfo = await api("GET", `/api/sites/${siteB}`);
  const ownerB = siteBInfo.json?.site?.ownerId;
  const siteSlugB = siteBInfo.json?.site?.slug;
  const homeB = await previewHtml(ownerB, siteSlugB);
  const fpA = globalThis.__shellA ?? "";
  const fpB = shellFingerprint(homeB.html);
  const differs = fpA !== "" && fpA !== fpB;
  check("S1-c4: two intakes differ in layout identity (design tokens)",
    differs, `A[${fpA}] vs B[${fpB}]`);

  // ---------- cleanup site B BEFORE FA site (sitesLimit) ----------
  const delB = await api("DELETE", `/api/sites/${siteB}`);
  check("site B deleted", delB.status === 200);

  // ---------- Persian RTL rendering ----------
  const wFa = await api("POST", "/api/wizard/plan", {
    intake: {
      siteName: "کافه فاز یک",
      businessType: "cafe",
      description: "تست رندر فارسی",
      audience: "مخاطب فارسی‌زبان",
      pages: ["خانه", "درباره ما", "تماس"],
      contentLocales: ["fa"],
      domainMode: "SUBDOMAIN",
      theme: "dark",
    },
  });
  const faSiteId = wFa.json?.siteId;
  const faJob = await waitJob(`/api/sites/${faSiteId}/plan-job`);
  check("FA plan DONE", faJob.status === "DONE");
  await api("POST", `/api/sites/${faSiteId}/build`);
  await waitJob(`/api/sites/${faSiteId}/job`);
  const faInfo = await api("GET", `/api/sites/${faSiteId}`);
  const faHome = await previewHtml(faInfo.json?.site?.ownerId, faInfo.json?.site?.slug);
  check("FA: renders RTL", faHome.status === 200 && /dir="rtl"/.test(faHome.html), String(faHome.status));
  check("FA: per-page Persian <title>", /<title>[^<]*کافه فاز یک[^<]*<\/title>/.test(faHome.html));
  const faAbout = await previewHtml(faInfo.json?.site?.ownerId, faInfo.json?.site?.slug, "درباره-ما");
  check("FA: Persian sub-page route → 200", faAbout.status === 200, String(faAbout.status));

  // ---------- cleanup ----------
  const delFa = await api("DELETE", `/api/sites/${faSiteId}`);
  check("FA site deleted", delFa.status === 200);

  console.log(failed === 0 ? "\nPhase 1 E2E smoke: all checks passed." : `\n${failed} check(s) FAILED`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
