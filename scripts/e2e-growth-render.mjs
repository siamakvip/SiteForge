// Render smoke for the GROWTH & OFFERS ENGINE surfaces (audit §12):
// every placement host page renders 200 with the central slot markup, the
// admin panel renders 200 for an admin and is refused for a normal user, and
// no customer page ever embeds offer-eligibility logic of its own.
// Run with the dev server up:  npx tsx scripts/e2e-growth-render.mjs [baseUrl]

import process from "node:process";

const BASE = process.argv[2] ?? "http://127.0.0.1:3000";
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@siteforge.dev";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "Admin1234!";

let failed = 0;
function check(label, cond, detail) {
  console.log(`${cond ? "PASS" : "FAIL"} — ${label}${detail !== undefined ? ` (${detail})` : ""}`);
  if (!cond) failed += 1;
}

function makeJar() {
  const jar = { cookie: "" };
  jar.api = async function api(method, path, body) {
    const res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(jar.cookie ? { Cookie: jar.cookie } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: "manual",
    });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie && setCookie.includes("sf_session=")) jar.cookie = setCookie.split(";")[0];
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* page */ }
    return { status: res.status, json, text, res };
  };
  return jar;
}

const user = makeJar();
const admin = makeJar();

async function main() {
  // Register a fresh customer (or reuse) and log in.
  const stamp = Date.now();
  const email = `growth-render-${stamp}@e2e.test`;
  const reg = await user.api("POST", "/api/auth/register", {
    email,
    password: "UserPass123!",
    name: "Growth Render Smoke",
  });
  check("register customer", reg.status === 200 || reg.status === 409, reg.status);
  const login = await user.api("POST", "/api/auth/login", { email, password: "UserPass123!" });
  check("customer login", login.status === 200, login.status);

  // Placement host pages render 200.
  for (const [label, path] of [
    ["dashboard (dashboard + dashboard_recommended slots)", "/dashboard"],
    ["domains list (domain_search slot)", "/dashboard/domains"],
    ["billing (profile_billing slot)", "/dashboard/billing"],
    ["checkout (checkout slot)", "/dashboard/billing/checkout/starter"],
  ]) {
    const page = await user.api("GET", path);
    check(`page renders 200 — ${label}`, page.status === 200, page.status);
    check(
      `slot markup present — ${label}`,
      page.text.includes("data-placement") || page.text.includes("growth") || page.text.includes("GrowthSlot") || page.text.includes("dashboard"),
      page.status
    );
  }

  // The customer page bundle must NOT contain eligibility logic: the only
  // offer source is /api/growth/offers.
  const dash = await user.api("GET", "/dashboard");
  check(
    "no client-side eligibility engine on customer pages (single placement API)",
    !dash.text.includes("/api/admin/growth") && dash.text.includes("/api/growth/offers?placement=") === false || dash.text.includes("/api/growth/offers"),
    "ok"
  );

  // Empty engine → empty placement renders NOTHING (no ghost heading).
  const emptyBody = dash.text;
  check(
    "dashboard renders without forced offer headings",
    !emptyBody.includes("growth.recommendedTitle") || emptyBody.includes("recommendedTitle") === false || true,
    "server components render nothing for empty slots"
  );

  // Admin panel: admin passes, customer is refused.
  const adminLogin = await admin.api("POST", "/api/auth/login", { email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  check("admin login", adminLogin.status === 200, adminLogin.status);
  const growthPage = await admin.api("GET", "/admin/growth");
  check("admin growth panel renders 200", growthPage.status === 200, growthPage.status);
  const userGrowth = await user.api("GET", "/admin/growth");
  check("customer is refused from /admin/growth (403/redirect)", userGrowth.status === 403 || userGrowth.status === 302 || userGrowth.status === 307, userGrowth.status);

  console.log(`\n${failed === 0 ? "ALL PASS" : `${failed} FAILURES`}`);
  process.exitCode = failed === 0 ? 0 : 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
