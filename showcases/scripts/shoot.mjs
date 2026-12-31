// Real browser screenshots for showcase sites (registry-driven).
// Usage: node scripts/shoot.mjs [--base http://localhost:3201] [--site <id> | all]
// Output: public/shots/<id>/*.png (then scripts/optimize.py --wide converts to webp)
import { chromium } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";

const arg = (name, def) => {
  const i = process.argv.indexOf("--" + name);
  return i >= 0 ? process.argv[i + 1] : def;
};
const base = arg("base", "http://localhost:3201");
const siteArg = arg("site", null);
if (!siteArg) {
  console.error("usage: node scripts/shoot.mjs --site <id|all>");
  process.exit(1);
}

const regSrc = readFileSync(path.resolve("src/lib/registry.ts"), "utf8");
const SITES = [...regSrc.matchAll(/\{\s*id:\s*"([^"]+)"[\s\S]*?hero:\s*"([^"]+)"[\s\S]*?shots:\s*\[([^\]]+)\]/g)].map((m) => ({
  id: m[1],
  hero: m[2],
  shots: [...m[3].matchAll(/"([^"]+)"/g)].map((x) => x[1]),
}));

const targets = siteArg === "all" ? SITES : SITES.filter((s) => s.id === siteArg);
const browser = await chromium.launch();

for (const site of targets) {
  const dir = path.join("public", "shots", site.id);
  mkdirSync(dir, { recursive: true });

  const fullPage = async (pagePath, outFile, viewport) => {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(base + pagePath + "/", { waitUntil: "networkidle", timeout: 45000 });
    // scroll through the page to trigger IntersectionObserver reveals, then back to top
    await page.evaluate(async () => {
      const step = Math.max(400, Math.floor(window.innerHeight * 0.8));
      const total = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
      for (let y = 0; y <= total; y += step) {
        window.scrollTo({ top: y, behavior: "instant" });
        await new Promise((r) => setTimeout(r, 70));
      }
      window.scrollTo({ top: 0, behavior: "instant" });
    });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(dir, outFile), fullPage: true });
    console.log(`${site.id}/${outFile}`);
    await ctx.close();
  };

  await fullPage(site.hero, "home-desktop.png", { width: 1440, height: 960 });
  if (site.shots[0]) await fullPage(site.shots[0], "shot-1-desktop.png", { width: 1440, height: 960 });
  if (site.shots[1]) await fullPage(site.shots[1], "shot-2-desktop.png", { width: 1440, height: 960 });
  await fullPage(site.hero, "home-mobile.png", { width: 390, height: 844 });
}

await browser.close();
console.log("done");
