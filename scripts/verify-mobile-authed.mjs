// Authed mobile checks: dashboard + admin at 390×844, FA then EN.
import { chromium } from "playwright";

const BASE = "http://127.0.0.1:3000";
const OUT = "/tmp/shots";
const browser = await chromium.launch();

async function authedSession(email, password, label) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 120)));
  page.on("pageerror", (e) => errs.push("pageerror: " + String(e).slice(0, 120)));
  await page.goto(BASE + "/login", { waitUntil: "domcontentloaded" });
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("button[type=submit]");
  await page.waitForURL((u) => u.pathname.startsWith("/dashboard") || u.pathname.startsWith("/admin"), { timeout: 60000 });

  for (const [loc, suffix] of [["fa", "fa"], ["en", "en"]]) {
    await ctx.addCookies([{ name: "sf_locale", value: loc, url: BASE }]);
    const paths = label === "admin" ? ["/admin", "/admin/users", "/admin/tickets"] : ["/dashboard", "/dashboard/sites", "/dashboard/usage", "/dashboard/sites"];
    for (const path of paths) {
      await page.goto(BASE + path, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(900);
      const over = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      const ok = over.sw <= over.cw + 1;
      console.log(`${ok ? "PASS" : "FAIL"}  no h-overflow ${label} ${suffix} ${path} — ${over.sw}/${over.cw}`);
      if (path === "/dashboard" || path === "/admin" || path === "/admin/users") {
        await page.screenshot({ path: `${OUT}/m-${label}-${suffix}-${path.replaceAll("/", "_")}.png` });
      }
    }
  }
  console.log(`console errors (${label}):`, errs.length ? errs.join(" | ") : "(none)");
  await ctx.close();
}

await authedSession("demo@siteforge.dev", "Demo1234!", "dashboard");
await authedSession("admin@siteforge.dev", "Admin1234!", "admin");
await browser.close();
console.log("DONE");
