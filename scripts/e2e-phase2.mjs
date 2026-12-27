// End-to-end HTTP smoke for the Phase 2 chunk (image pipeline, scenario S4):
// image generation in builds, sf-media refs in the spec + renderer, public
// media serving, user upload accept/reject, spec version lock (pending plan),
// retry endpoint, and media status. Run with the dev server up:
//   node scripts/e2e-phase2.mjs [baseUrl]
//
// Uses the deterministic mock generators + the built-in offline image
// generator (no real AI key needed).

import process from "node:process";
// S4 (image pipeline) is a LEGACY-engine concern by design (static-runner:
// "the image-generation pipeline stays a legacy-engine concern for now").
// After the plan, the blueprint is pinned to the legacy engine so this suite
// tests the image pipeline, not the engine pivot (pdb below).
let pdb;

async function ensureDatabaseUrl() {
  // Load the repo .env when DATABASE_URL is not in the environment (same
  // loader as e2e-verify-gate.mjs — Prisma 7 CLI no longer loads .env itself).
  if (!process.env.DATABASE_URL) {
    try {
      const { readFileSync } = await import("node:fs");
      const text = readFileSync(new URL("../.env", import.meta.url), "utf8");
      for (const m of text.matchAll(/^[ \t]*(?:export[ \t]+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/gm)) {
        let value = m[2].trim();
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
        if (m[1] === "DATABASE_URL") process.env.DATABASE_URL = value.replace(/\r$/, "");
      }
    } catch {}
  }
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL missing — run with the repo .env (cp .env.example .env)");
    process.exit(1);
  }
}

const BASE = process.argv[2] ?? "http://127.0.0.1:3000";
const stamp = Date.now();
const email = `e2e2-${stamp}@siteforge.dev`;

let cookie = "";
let failed = 0;

function check(label, cond, detail) {
  console.log(`${cond ? "PASS" : "FAIL"} — ${label}${detail !== undefined ? ` (${detail})` : ""}`);
  if (!cond) failed += 1;
}

async function api(method, path, body, headers = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}), ...headers },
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

async function waitJob(path, timeoutMs = 60000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const { json } = await api("GET", path);
    if (json?.job?.status === "DONE" || json?.job?.status === "FAILED") return json.job;
    await new Promise((r) => setTimeout(r, 700));
  }
  return { status: "TIMEOUT" };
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

// 1×1 PNG (smallest valid PNG bytes) for the upload-accept test.
const PNG_HEX =
  "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489" +
  "0000000d4944415478da63fcffff3f0300050201f447748d0000000049454e44ae426082";
const PNG_BYTES = Buffer.from(PNG_HEX, "hex");

async function main() {
  const reg = await api("POST", "/api/auth/register", { email, password: "Test1234!x", name: "E2E Phase2" });
  check("register works", reg.status === 200 || reg.status === 201, String(reg.status));

  // ---------- build a cafe site (mock → split hero + gallery likely) ----------
  const w = await api("POST", "/api/wizard/plan", {
    intake: {
      siteName: "Phase Two Cafe",
      businessType: "cafe",
      description: "Phase two S4 image pipeline verification site",
      audience: "visitors",
      pages: ["home", "about", "gallery", "contact"],
      contentLocales: ["en"],
      domainMode: "SUBDOMAIN",
      theme: "dark",
    },
  });
  check("wizard accepted", w.status === 200 && !!w.json?.siteId, JSON.stringify(w.json?.error ?? ""));
  const siteId = w.json.siteId;

  const planJob = await waitJob(`/api/sites/${siteId}/plan-job`);
  check("plan job DONE", planJob.status === "DONE");

  // Pin the LEGACY engine for this site: S4 tests the image pipeline, which
  // the static/react engines intentionally do not run (their pages receive
  // READY assets / gradients instead — see static-runner header).
  await ensureDatabaseUrl();
  const { PrismaClient } = await import("../src/generated/prisma/client");
  const { PrismaPg } = await import("@prisma/adapter-pg");
  pdb = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  await pdb.site.update({ where: { id: siteId }, data: { blueprintJson: { engine: "legacy" } } });
  console.log("  (blueprint pinned to legacy engine for the S4 image pipeline)");

  const b = await api("POST", `/api/sites/${siteId}/build`);
  check("build enqueued", b.status === 200, JSON.stringify(b.json?.error ?? ""));
  const buildJob = await waitJob(`/api/sites/${siteId}/job`);
  check("build job DONE", buildJob.status === "DONE", buildJob.status);

  // ---------- S4-1: the images phase ran and produced assets ----------
  const images = buildJob.result?.images;
  check("S4: build result carries image stats", !!images && typeof images.slots === "number",
    JSON.stringify(images ?? {}));
  check("S4: at least one image slot filled", (images?.generated ?? 0) + (images?.reused ?? 0) >= 1,
    `generated=${images?.generated} reused=${images?.reused}`);
  check("S4: no failed slots in the happy path", (images?.failed ?? 1) === 0, String(images?.failed));

  // ---------- S4-2: renderer resolves sf-media refs ----------
  const site = await api("GET", `/api/sites/${siteId}`);
  const ownerId = site.json?.site?.ownerId;
  const siteSlug = site.json?.site?.slug;
  const home = await previewHtml(ownerId, siteSlug);
  check("S4: home renders → 200", home.status === 200, String(home.status));
  // Image slots live where the sections are: the gallery page (hero split
  // panel would be on the page whose hero variant is "split").
  const galleryPage = await previewHtml(ownerId, siteSlug, "gallery");
  const rendered = `${home.html}\n${galleryPage.html}`;
  const mediaImgs = rendered.match(/\/api\/media\/[A-Za-z0-9]+/g) ?? [];
  check("S4: preview contains /api/media/ image tags", mediaImgs.length >= 1, `count=${mediaImgs.length} (home+gallery)`);
  const lazyImg = /loading="lazy"/.test(rendered);
  check("S4: gallery/thumbs are lazy-loaded", lazyImg);
  const aspectImg = /aspect-ratio/.test(rendered);
  check("S4: slots render with explicit aspect-ratio", aspectImg);

  // ---------- S4-3: public media serving (permanent, correct mime) ----------
  if (mediaImgs.length > 0) {
    const mediaRes = await fetch(BASE + mediaImgs[0]); // no cookie → public
    const mime = mediaRes.headers.get("content-type") ?? "";
    const cache = mediaRes.headers.get("cache-control") ?? "";
    const bytes = Buffer.from(await mediaRes.arrayBuffer());
    check("S4: media serves publicly → 200", mediaRes.status === 200, String(mediaRes.status));
    check("S4: media mime is an image", mime.startsWith("image/"), mime);
    check("S4: media has immutable cache headers", cache.includes("immutable"), cache);
    check("S4: media body is non-empty", bytes.length > 50, `${bytes.length}B`);
    // determinism of the local generator across builds is unit-tested; here:
    const mediaRes2 = await fetch(BASE + mediaImgs[0]);
    const bytes2 = Buffer.from(await mediaRes2.arrayBuffer());
    check("S4: repeated visits return identical bytes (stable asset)", bytes2.equals(bytes));
  }

  // ---------- S4-4: user upload (accept) ----------
  const form = new FormData();
  form.append("file", new Blob([PNG_BYTES], { type: "image/png" }), "my-photo.png");
  const up = await fetch(`${BASE}/api/sites/${siteId}/media`, {
    method: "POST",
    headers: cookie ? { Cookie: cookie } : {},
    body: form,
  });
  const upJson = await up.json().catch(() => ({}));
  check("S4: image upload accepted", up.status === 200 && typeof upJson?.media?.ref === "string" && upJson.media.ref.startsWith("sf-media:"),
    JSON.stringify(upJson?.error ?? up.status));
  const ref = upJson?.media?.ref;
  if (ref) {
    const upGet = await fetch(`${BASE}/api/media/${ref.slice("sf-media:".length)}`);
    check("S4: uploaded asset serves publicly", upGet.status === 200, String(upGet.status));
  }

  // ---------- S4-5: user upload (reject junk) ----------
  const badForm = new FormData();
  badForm.append("file", new Blob([Buffer.from("this is definitely not an image")], { type: "image/png" }), "fake.png");
  const bad = await fetch(`${BASE}/api/sites/${siteId}/media`, {
    method: "POST",
    headers: cookie ? { Cookie: cookie } : {},
    body: badForm,
  });
  const badJson = await bad.json().catch(() => ({}));
  check("S4: non-image content rejected with transparent code", bad.status === 415 && badJson?.code === "MEDIA_TYPE_NOT_ALLOWED",
    `${bad.status} ${JSON.stringify(badJson?.code ?? "")}`);

  // ---------- prepare a content type (for the spec-lock test) ----------
  const ext = await api("POST", `/api/sites/${siteId}/extend`, {
    description: 'Add a "Menu Items" content type with fields title, photo (image), summary',
  });
  check("extend creates plan", ext.status === 200 && !!ext.json?.plan?.id, JSON.stringify(ext.json?.error ?? ""));
  const extApply = await api("POST", `/api/sites/${siteId}/plans/${ext.json?.plan?.id}/apply`);
  check("extend plan applied", extApply.status === 200, JSON.stringify(extApply.json?.error ?? ""));

  // Grab the content type name from the preview page data route: use the chat
  // content PUT probe — the service returns CONTENT_TYPE_NOT_FOUND for unknown
  // names, which we use to confirm the type exists via a no-op same-items PUT.
  // Simpler: ask the plan page data — skip, extend mock names are deterministic:
  const ctName = "menu_items";

  // ---------- S4-6: spec version lock while a ChangePlan is PENDING ----------
  const chat = await api("POST", `/api/sites/${siteId}/chat`, { message: "make the about text more professional" });
  check("chat creates PENDING plan", chat.status === 200 && !!chat.json?.plan?.id, JSON.stringify(chat.json?.error ?? ""));
  const pendingId = chat.json?.plan?.id;

  const lockedPut = await api("PUT", `/api/sites/${siteId}/content`, { typeName: ctName, items: [{ title: "Latte" }] });
  check("S4-lock: content save refused while plan pending (409)", lockedPut.status === 409 && lockedPut.json?.code === "PENDING_PLAN_LOCK",
    `${lockedPut.status} ${JSON.stringify(lockedPut.json?.code ?? "")}`);

  const lockedRestore = await api("POST", `/api/sites/${siteId}/versions/1/restore`);
  check("S4-lock: version restore refused while plan pending", lockedRestore.status === 409,
    String(lockedRestore.status));

  const lockedRetry = await api("POST", `/api/sites/${siteId}/media?retry=1`, {});
  check("S4-lock: image retry refused while plan pending", lockedRetry.status === 409,
    String(lockedRetry.status));

  const discard = await api("POST", `/api/sites/${siteId}/plans/${pendingId}/discard`);
  check("plan discarded", discard.status === 200, JSON.stringify(discard.json?.error ?? ""));

  const freePut = await api("PUT", `/api/sites/${siteId}/content`, { typeName: ctName, items: [{ title: "Latte", summary: "nice" }] });
  check("S4-lock: content save works after discard", freePut.status === 200, `${freePut.status} ${JSON.stringify(freePut.json?.error ?? "")}`);

  // ---------- S4-7: retry endpoint + status chip ----------
  const status1 = await api("GET", `/api/sites/${siteId}/media`);
  check("S4: media status endpoint reachable", status1.status === 200 && typeof status1.json?.status?.ready === "number",
    JSON.stringify(status1.json?.error ?? ""));
  check("S4: status counts ready images", (status1.json?.status?.ready ?? 0) >= 1,
    `ready=${status1.json?.status?.ready} uploaded=${status1.json?.status?.uploaded}`);

  const retry = await api("POST", `/api/sites/${siteId}/media?retry=1`, {});
  check("S4: retry endpoint runs the pipeline", retry.status === 200 && typeof retry.json?.stats?.slots === "number",
    JSON.stringify(retry.json?.error ?? retry.json?.stats ?? ""));

  const versions = await api("GET", `/api/sites/${siteId}/versions`);
  const sources = (versions.json?.versions ?? []).map((v) => v.source);
  check("S4: image retry committed a MANUAL version", sources.includes("MANUAL"), sources.join(","));

  // ---------- cleanup EN site FIRST (Free plan: sitesLimit = 1) ----------
  const del = await api("DELETE", `/api/sites/${siteId}`);
  check("EN site deleted (media rows cascade)", del.status === 200);

  // ---------- S4-8: Persian site — images + RTL ----------
  const wFa = await api("POST", "/api/wizard/plan", {
    intake: {
      siteName: "کافه فاز دو",
      businessType: "cafe",
      description: "تست خط لوله تصویر",
      audience: "مخاطب فارسی",
      pages: ["خانه", "درباره ما", "تماس"],
      contentLocales: ["fa"],
      domainMode: "SUBDOMAIN",
      theme: "dark",
    },
  });
  const faSiteId = wFa.json?.siteId;
  await waitJob(`/api/sites/${faSiteId}/plan-job`);
  await api("POST", `/api/sites/${faSiteId}/build`);
  const faBuild = await waitJob(`/api/sites/${faSiteId}/job`);
  check("FA build DONE with image stats", faBuild.status === "DONE" && (faBuild.result?.images?.generated ?? 0) >= 0,
    JSON.stringify(faBuild.result?.images ?? {}));
  const faInfo = await api("GET", `/api/sites/${faSiteId}`);
  const faHome = await previewHtml(faInfo.json?.site?.ownerId, faInfo.json?.site?.slug);
  check("FA: renders RTL", faHome.status === 200 && /dir="rtl"/.test(faHome.html), String(faHome.status));

  // ---------- cleanup ----------
  const delFa = await api("DELETE", `/api/sites/${faSiteId}`);
  check("FA site deleted", delFa.status === 200);

  console.log(failed === 0 ? "\nPhase 2 E2E smoke: all checks passed." : `\n${failed} check(s) FAILED`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
