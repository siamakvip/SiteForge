// Dev helper: create ONE persistent READY site (bundle engine) for browser
// testing. Register → plan → build, then print ownerId/slug/email.
const BASE = process.argv[2] ?? "http://127.0.0.1:3000";
const stamp = Date.now();
const email = `ui-${stamp}@siteforge.dev`;

let cookie = "";

async function api(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie && setCookie.includes("sf_session=")) cookie = setCookie.split(";")[0];
  let json = null;
  try { json = await res.json(); } catch {}
  return { status: res.status, json };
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

async function main() {
  await api("POST", "/api/auth/register", { email, password: "Test1234!x", name: "UI Tester" });
  const w = await api("POST", "/api/wizard/plan", {
    intake: {
      siteName: "UI Test Cafe",
      businessType: "cafe",
      description: "Browser UI test site with menu, gallery and contact sections",
      audience: "visitors",
      pages: ["home", "about", "contact"],
      contentLocales: ["en"],
      domainMode: "SUBDOMAIN",
      theme: "dark",
    },
  });
  const siteId = w.json.siteId;
  const planJob = await waitJob(`/api/sites/${siteId}/plan-job`);
  if (planJob.status !== "DONE") throw new Error("plan failed: " + planJob.status);
  const b = await api("POST", `/api/sites/${siteId}/build`);
  const buildJob = await waitJob(`/api/sites/${siteId}/job`);
  if (buildJob.status !== "DONE") throw new Error("build failed: " + buildJob.status);
  const site = await api("GET", `/api/sites/${siteId}`);
  console.log(JSON.stringify({ email, password: "Test1234!x", cookie, siteId, ownerId: site.json?.site?.ownerId ?? w.json.ownerId, slug: site.json?.site?.slug ?? w.json.slug, engine: site.json?.site?.engine ?? w.json.engine }));
}

main().catch((e) => { console.error(e.message); process.exit(1); });
