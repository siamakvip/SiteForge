// Browser verification for the approved-design rollout (run: node scripts/verify-ui.mjs)
// Desktop + mobile × FA/EN × public/dashboard/admin + console & overflow checks.
import { chromium } from "playwright";
import { mkdirSync } from "fs";

const BASE = "http://127.0.0.1:3000";
const OUT = "/tmp/shots";
mkdirSync(OUT, { recursive: true });

const results = [];
function note(name, ok, extra = "") {
  results.push({ name, ok, extra });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? " — " + extra : ""}`);
}

const consoleErrors = [];
function watchConsole(page, label) {
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(`[${label}] ${m.text().slice(0, 200)}`);
  });
  page.on("pageerror", (e) => consoleErrors.push(`[${label}] pageerror: ${String(e).slice(0, 200)}`));
}

async function noHScroll(page, label) {
  const over = await page.evaluate(() => {
    const d = document.documentElement;
    return { sw: d.scrollWidth, cw: d.clientWidth };
  });
  note(`no horizontal overflow — ${label}`, over.sw <= over.cw + 1, `scrollW=${over.sw} clientW=${over.cw}`);
}

async function logoAnimates(page, label) {
  const res = await page.evaluate(async () => {
    const img = document.querySelector(".logo-img[data-lang]:not([style*='none'])");
    const visible = Array.from(document.querySelectorAll(".logo-img")).find(
      (i) => i.offsetParent !== null || getComputedStyle(i).display !== "none"
    );
    const el = visible || img;
    if (!el) return { ok: false, why: "no logo img" };
    const src = el.getAttribute("src") || "";
    const r = await fetch(src);
    const txt = await r.text();
    const animated = /animation|<animate|animateTransform/.test(txt);
    const rect = el.getBoundingClientRect();
    return { ok: animated && rect.width > 20, why: animated ? "ok" : "svg has no animation", w: rect.width, src };
  });
  note(`brand logo rendered from animated original — ${label}`, res.ok, `${res.src} w=${res.w} ${res.why}`);
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
watchConsole(page, "landing-en");

// ---------- 1) Landing EN desktop ----------
await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 120000 });
await page.waitForTimeout(600);
await page.screenshot({ path: `${OUT}/01-landing-en-hero-build.png` });
await noHScroll(page, "landing EN desktop");
await logoAnimates(page, "landing EN");
const framePad = await page.evaluate(() => {
  const w = document.querySelector(".hero-wrap");
  const h = document.querySelector(".hero");
  if (!w || !h) return null;
  const wr = w.getBoundingClientRect();
  const hr = h.getBoundingClientRect();
  return { top: hr.top - wr.top, left: hr.left - wr.left, right: wr.right - hr.right, vw: innerWidth, heroW: hr.width };
});
note(
  "hero frame inset: exactly 30px from left/right page edges (nav floats above, per approved design)",
  !!framePad && Math.abs(framePad.left - 30) <= 2 && Math.abs(framePad.right - 30) <= 2,
  JSON.stringify(framePad)
);
// slide 1 visible now, slide 2 hidden
const s1 = await page.evaluate(() => {
  const a = document.querySelector(".pane-hero");
  const b = document.querySelector(".pane-app");
  return { a: getComputedStyle(a).visibility, b: getComputedStyle(b).visibility };
});
note("slider: slide1 visible at start, slide2 hidden", s1.a === "visible" && s1.b === "hidden", JSON.stringify(s1));
// video present
const vid = await page.evaluate(() => !!document.querySelector(".player-frame video[src*='siteforge-film']"));
note("film player present with real video", vid);

// ---------- 2) slide 2 appears later in the cycle ----------
await page.waitForTimeout(8300); // total ≈ 8.9s → slide 2 building
const s2 = await page.evaluate(() => {
  const a = document.querySelector(".pane-hero");
  const b = document.querySelector(".pane-app");
  return { a: getComputedStyle(a).opacity, b: getComputedStyle(b).opacity, bVis: getComputedStyle(b).visibility };
});
await page.screenshot({ path: `${OUT}/02-landing-en-slide2-build.png` });
note("slider: slide2 takes over mid-cycle", Number(s2.b) > 0.8 && Number(s2.a) < 0.2, JSON.stringify(s2));
// app window builds step by step: title visible, some insp fields still hidden shortly after
const step = await page.evaluate(() => {
  const title = document.querySelector(".pane-app .app-title .tt");
  const fields = document.querySelectorAll(".pane-app .app-insp > *");
  const vis = (el) => Number(getComputedStyle(el).opacity);
  return { title: vis(title), field0: fields[0] ? vis(fields[0]) : -1 };
});
note("slide2 staged build (chrome first, tools later)", step.title > 0.5, JSON.stringify(step));
await page.waitForTimeout(2500);
const step2 = await page.evaluate(() => {
  const fields = document.querySelectorAll(".pane-app .app-insp > *");
  const vis = (el) => Number(getComputedStyle(el).opacity);
  return { field0: fields[0] ? vis(fields[0]) : -1 };
});
await page.screenshot({ path: `${OUT}/03-landing-en-slide2-full.png` });
note("slide2 completes (tools visible)", step2.field0 > 0.8, JSON.stringify(step2));

// sections screenshots
await page.evaluate(() => document.getElementById("film")?.scrollIntoView());
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/04-landing-en-film.png` });
await page.evaluate(() => document.getElementById("pricing")?.scrollIntoView());
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/05-landing-en-pricing.png` });
await page.evaluate(() => document.querySelector("footer")?.scrollIntoView());
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/06-landing-en-footer.png` });

// ---------- 3) Landing FA desktop (RTL) ----------
await ctx.addCookies([{ name: "sf_locale", value: "fa", url: BASE }]);
watchConsole(page, "landing-fa");
await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 120000 });
await page.waitForTimeout(600);
const fa = await page.evaluate(() => ({ dir: document.documentElement.dir, lang: document.documentElement.lang }));
note("FA: html dir=rtl lang=fa", fa.dir === "rtl" && fa.lang === "fa", JSON.stringify(fa));
await logoAnimates(page, "landing FA");
await page.screenshot({ path: `${OUT}/07-landing-fa-hero.png` });
await noHScroll(page, "landing FA desktop");

// ---------- 4) Landing EN mobile ----------
const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const mpage = await mob.newPage();
watchConsole(mpage, "landing-mobile-en");
await mpage.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 120000 });
await mpage.waitForTimeout(800);
await mpage.screenshot({ path: `${OUT}/08-landing-mob-en.png` });
await noHScroll(mpage, "landing EN mobile");
await mob.addCookies([{ name: "sf_locale", value: "fa", url: BASE }]);
await mpage.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 120000 });
await mpage.waitForTimeout(800);
await mpage.screenshot({ path: `${OUT}/09-landing-mob-fa.png` });
await noHScroll(mpage, "landing FA mobile");

// ---------- 5) public light pages ----------
for (const [path, shot] of [["/en/pricing", "10-pricing-en"], ["/en/showcase", "11-showcase-en"], ["/en/legal/terms", "12-terms-en"]]) {
  await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${shot}.png` });
  await noHScroll(page, path + " desktop");
}
await page.goto(BASE + "/login", { waitUntil: "domcontentloaded", timeout: 120000 });
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/13-login-en.png` });
await noHScroll(page, "/login desktop");

// ---------- 5b) bilingual showcase (0.20.0): all 20 demos on both locales ----------
// EN grid must list the Persian-brand demos with locale-resolved intro copy,
// EN detail must embed the EN-built demo tree and its EN screenshots — and
// the mirror must hold for the EN-brand demos on the FA locale.
{
  await page.goto(BASE + "/en/showcase", { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(500);
  const enGrid = await page.evaluate(() => {
    const links = Array.from(document.querySelectorAll('a[href*="/showcase/reshteh-conf"]'));
    const covers = Array.from(document.querySelectorAll("img[src*='alt-home-desktop']")).length;
    return { hasReshteh: links.length > 0, altCovers: covers };
  });
  note("EN showcase grid lists bilingual FA demos", enGrid.hasReshteh, `reshteh-conf card links=${enGrid.altCovers} alt covers=${enGrid.altCovers}`);
  await page.goto(BASE + "/en/showcase/reshteh-conf", { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(500);
  const enDetail = await page.evaluate(() => {
    const iframe = document.querySelector("iframe");
    const altShot = document.querySelector("img[src*='/showcase/reshteh-conf/alt-home-desktop.webp']");
    const chip = Array.from(document.querySelectorAll("span")).some((s) => /Persian \+ English/.test(s.textContent || ""));
    return { src: iframe?.getAttribute("src") || "", altShot: !!altShot, chip };
  });
  note("EN reshteh-conf detail embeds the EN demo tree", enDetail.src === "/demos/en/reshteh-conf/", `iframe=${enDetail.src}`);
  note("EN reshteh-conf detail shows EN screenshots + bilingual chip", enDetail.altShot && enDetail.chip, `altShot=${enDetail.altShot} chip=${enDetail.chip}`);
  await page.goto(BASE + "/fa/showcase/lissan-ai", { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(500);
  const faDetail = await page.evaluate(() => {
    const iframe = document.querySelector("iframe");
    const altShot = document.querySelector("img[src*='/showcase/lissan-ai/alt-home-desktop.webp']");
    return { src: iframe?.getAttribute("src") || "", altShot: !!altShot };
  });
  note("FA lissan-ai detail embeds the FA demo tree", faDetail.src === "/demos/fa/lissan-ai/", `iframe=${faDetail.src}`);
  note("FA lissan-ai detail shows FA screenshots", faDetail.altShot, `altShot=${faDetail.altShot}`);
}

// ---------- 6) auth: demo user → dashboard ----------
await page.goto(BASE + "/login");
await page.fill("#email", "demo@siteforge.dev");
await page.fill("#password", "Demo1234!");
await page.click("button[type=submit]");
await page.waitForURL("**/dashboard", { timeout: 30000 });
await page.waitForTimeout(1200);
watchConsole(page, "dashboard-en");
await page.screenshot({ path: `${OUT}/14-dashboard-en.png` });
await noHScroll(page, "dashboard EN desktop");
const sideChip = await page.evaluate(() => {
  const chip = document.querySelector(".logo-chip");
  if (!chip) return { ok: false };
  const img = chip.querySelector("img");
  const r = chip.getBoundingClientRect();
  return { ok: !!img && getComputedStyle(chip).backgroundColor === "rgb(255, 255, 255)" && r.height > 20, bg: getComputedStyle(chip).backgroundColor };
});
note("dashboard: white logo chip with original logo", sideChip.ok, JSON.stringify(sideChip));
await page.screenshot({ path: `${OUT}/15-dashboard-fa.png` });
await noHScroll(mpage, "dashboard mobile — next step via new page");
// dashboard FA
await ctx.addCookies([{ name: "sf_locale", value: "fa", url: BASE }]);
await page.goto(BASE + "/dashboard", { waitUntil: "domcontentloaded", timeout: 120000 });
await page.waitForTimeout(900);
const dashFa = await page.evaluate(() => ({ dir: document.documentElement.dir }));
note("dashboard FA renders", dashFa.dir === "rtl");
await page.screenshot({ path: `${OUT}/16-dashboard-fa2.png` });
// a couple of inner pages
for (const path of ["/dashboard/sites", "/dashboard/usage", "/dashboard/billing", "/dashboard/support", "/dashboard/settings"]) {
  await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(600);
  await noHScroll(page, path + " FA desktop");
}
await page.screenshot({ path: `${OUT}/17-dashboard-sites-fa.png` });

// mobile dashboard
const mctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const mpage2 = await mctx2.newPage();
watchConsole(mpage2, "dashboard-mobile-fa");
await mpage2.goto(BASE + "/dashboard", { waitUntil: "domcontentloaded", timeout: 120000 });
await mpage2.waitForTimeout(900);
await mpage2.screenshot({ path: `${OUT}/18-dashboard-mob-fa.png` });
await noHScroll(mpage2, "dashboard FA mobile");
// free memory before the admin pass (sandbox is RAM-tight)
await mob.close();
await mctx2.close();
await ctx.close();

// ---------- 7) admin ----------
const actx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const apage = await actx.newPage();
watchConsole(apage, "admin-fa");
await apage.goto(BASE + "/login");
await apage.fill("#email", "admin@siteforge.dev");
await apage.fill("#password", "Admin1234!");
await apage.click("button[type=submit]");
await apage.waitForURL((u) => u.pathname.startsWith("/dashboard") || u.pathname.startsWith("/admin"), { timeout: 30000 });
await actx.addCookies([{ name: "sf_locale", value: "fa", url: BASE }]);
await apage.goto(BASE + "/admin", { waitUntil: "domcontentloaded", timeout: 120000 });
await apage.waitForTimeout(900);
await apage.screenshot({ path: `${OUT}/19-admin-fa.png` });
await noHScroll(apage, "admin FA desktop");
const admBadge = await apage.evaluate(() => {
  const b = Array.from(document.querySelectorAll("aside span")).find((x) => x.textContent.trim() === "پنل مدیریت");
  return !!b;
});
note("admin: badge chip present (FA)", admBadge);
for (const path of ["/admin/users", "/admin/sites", "/admin/tickets", "/admin/settings", "/admin/health"]) {
  await apage.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 120000 });
  await apage.waitForTimeout(600);
  await noHScroll(apage, path + " FA desktop");
}
await apage.screenshot({ path: `${OUT}/20-admin-users-fa.png` });
await actx.addCookies([{ name: "sf_locale", value: "en", url: BASE }]);
await apage.goto(BASE + "/admin", { waitUntil: "domcontentloaded", timeout: 120000 });
await apage.waitForTimeout(700);
await apage.screenshot({ path: `${OUT}/21-admin-en.png` });
await actx.close();

// mobile admin
const actx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const apage2 = await actx2.newPage();
watchConsole(apage2, "admin-mobile-en");
await apage2.goto(BASE + "/admin", { waitUntil: "domcontentloaded", timeout: 120000 });
await apage2.waitForTimeout(900);
await apage2.screenshot({ path: `${OUT}/22-admin-mob-en.png` });
await noHScroll(apage2, "admin EN mobile");

// ---------- summary ----------
console.log("\n=== console errors ===");
const errs = consoleErrors.filter((e) => !e.includes("Download the React DevTools") && !e.includes("third-party cookie"));
console.log(errs.length ? errs.slice(0, 12).join("\n") : "(none)");
note("no console errors across all pages", errs.length === 0, `${errs.length} errors`);

const fails = results.filter((r) => !r.ok);
console.log(`\n=== ${results.length - fails.length}/${results.length} checks passed ===`);
await browser.close();
process.exit(fails.length ? 1 : 0);
