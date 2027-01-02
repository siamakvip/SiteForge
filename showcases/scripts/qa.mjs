// Browser QA across all showcase sites (registry-driven).
// Usage: node scripts/qa.mjs [--base http://localhost:3201] [--site <id>] [--widths 1440,768,390] [--out report.json]
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const arg = (name, def) => {
  const i = process.argv.indexOf("--" + name);
  return i >= 0 ? process.argv[i + 1] : def;
};

const base = arg("base", "http://localhost:3201");
const onlySite = arg("site", null);
const widths = arg("widths", "1440,768,390").split(",").map(Number);
const outPath = arg("out", "qa-report.json");

const regSrc = readFileSync(path.resolve("src/lib/registry.ts"), "utf8");
const SITES = [...regSrc.matchAll(/\{\s*id:\s*"([^"]+)"[\s\S]*?pages:\s*\[([^\]]+)\][\s\S]*?\}/g)].map((m) => ({
  id: m[1],
  pages: [...m[2].matchAll(/"([^"]+)"/g)].map((x) => x[1]),
}));

// Bilingual alt trees (0.20.0): crawl the translated trees too — every alt
// page must load cleanly (no 404 hrefs, no overflow, no broken assets).
const altSrc = readFileSync(path.resolve("src/lib/alt-trees.ts"), "utf8");
const ALT_SITES = [...altSrc.matchAll(/altId:\s*"([^"]+)"[\s\S]*?pages:\s*\[([^\]]+)\]/g)].map((m) => ({
  id: m[1],
  pages: [...m[2].matchAll(/"([^"]+)"/g)].map((x) => x[1]),
  alt: true,
}));

const report = { base, widths, sites: {}, totals: { pages: 0, errors: 0, overflows: 0, brokenAssets: 0 } };
const browser = await chromium.launch();

for (const site of [...SITES, ...ALT_SITES]) {
  if (onlySite && site.id !== onlySite) continue;
  const siteRep = {};
  for (const pagePath of site.pages) {
    report.totals.pages++;
    const pageRep = [];
    for (const w of widths) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
      const page = await ctx.newPage();
      const issues = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") issues.push({ kind: "console", text: msg.text().slice(0, 200) });
      });
      page.on("pageerror", (err) => issues.push({ kind: "pageerror", text: String(err).slice(0, 200) }));
      page.on("response", (res) => {
        if (res.status() >= 400) issues.push({ kind: "http", status: res.status(), url: res.url().replace(base, "") });
      });
      try {
        await page.goto(base + pagePath + "/", { waitUntil: "networkidle", timeout: 30000 });
      } catch (e) {
        issues.push({ kind: "goto", text: String(e).slice(0, 160) });
        pageRep.push({ width: w, issues });
        await ctx.close();
        continue;
      }
      await page.waitForTimeout(350);
      const brokenImgs = await page.$$eval("img", (imgs) =>
        imgs.filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute("src")).map((i) => i.getAttribute("src")),
      );
      for (const src of brokenImgs) issues.push({ kind: "broken-img", src });
      const overflow = await page.evaluate(() => {
        const d = document.documentElement;
        return { sw: d.scrollWidth, cw: d.clientWidth };
      });
      if (overflow.sw > overflow.cw + 1) issues.push({ kind: "overflow", ...overflow });
      pageRep.push({ width: w, issues });
      await ctx.close();
    }
    siteRep[pagePath] = pageRep;
    for (const r of pageRep) {
      for (const i of r.issues) {
        if (i.kind === "overflow") report.totals.overflows++;
        else if (i.kind === "broken-img" || i.kind === "http") report.totals.brokenAssets++;
        else report.totals.errors++;
      }
    }
  }
  report.sites[site.alt ? `${site.id}·alt` : site.id] = siteRep;
  const bad = Object.entries(siteRep).filter(([, rows]) => rows.some((r) => r.issues.length));
  console.log(`${site.id}: ${site.pages.length} pages, ${bad.length} with issues`);
}

await browser.close();
writeFileSync(outPath, JSON.stringify(report, null, 2));
console.log("\nTOTALS:", report.totals, "\nreport:", outPath);
