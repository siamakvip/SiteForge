// End-to-end HTTP + DB acceptance for the DOMAIN MANAGEMENT SYSTEM (phase 1:
// stub provider — the ONLY non-Vercel adapter, registered exclusively when
// DOMAINS_TEST_ADAPTER=1 and NODE_ENV != production).
//
//   A. admin enables the stub provider + feature toggles
//   B. happy path: purchase → mock pay → REGISTER job → asset ACTIVE
//   C. duplicate prevention: one ACTIVE order per domain name (same customer
//      AND a second customer)
//   D. unknown registration state: order stays SUBMITTED — never re-sent
//   E. renewal: happy + deterministic provider failure → REFUND_PENDING →
//      admin marks refunded
//   F. nameservers update
//   G. IDOR: customer B cannot see or touch customer A's domain
//   H. payment failure after order creation → order CANCELLED (name freed)
//   I. provider misconfig → DOMAINS_NOT_CONFIGURED (no silent fallback)
//   J. reconciliation endpoint runs against an ACTIVE asset
//
// Run with the app up (inline worker, mock payments, seeded admin) AND:
//   DOMAINS_TEST_ADAPTER=1  DOMAIN_PROVIDER=stub
//   npx tsx scripts/e2e-domains.mjs [baseUrl]

import process from "node:process";
import "dotenv/config";
import { writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { mkdirSync } from "node:fs";

const BASE = process.argv[2] ?? "http://127.0.0.1:3000";
const stamp = Date.now();
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@siteforge.dev";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "Admin1234!";

let failed = 0;
function check(label, cond, detail) {
  console.log(`${cond ? "PASS" : "FAIL"} — ${label}${detail !== undefined ? ` (${detail})` : ""}`);
  if (!cond) failed += 1;
}

// The stub adapter reads this script file PER REQUEST (fresh adapter per API
// call) — rewriting it between steps scripts provider behavior. The path is
// FIXED and must be given to the SERVER as DOMAINS_STUB_SCRIPT when starting
// it, so the server reads the same file this script rewrites.
const scriptPath = process.env.E2E_DOMAINS_STUB_SCRIPT ?? "/tmp/sf-domains-stub.json";
function setScript(obj) {
  mkdirSync(dirname(scriptPath), { recursive: true });
  writeFileSync(scriptPath, JSON.stringify(obj));
}

function makeApi(cookieJar) {
  return async function api(method, path, body, headers = {}) {
    const res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(cookieJar.cookie ? { Cookie: cookieJar.cookie } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie && setCookie.includes("sf_session=")) cookieJar.cookie = setCookie.split(";")[0];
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

const adminJar = { cookie: "" };
const aJar = { cookie: "" };
const bJar = { cookie: "" };
const admin = makeApi(adminJar);

async function registerUser(api, email) {
  const res = await api("POST", "/api/auth/register", {
    email,
    password: "UserPass123!",
    name: "E2E Domain User",
  });
  if (res.status !== 200) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.json)}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(condFn, { tries = 30, delayMs = 500, label = "condition" } = {}) {
  for (let i = 0; i < tries; i += 1) {
    const v = await condFn();
    if (v) return v;
    await sleep(delayMs);
  }
  throw new Error(`timeout waiting for ${label}`);
}

let pdb = null;

async function main() {
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith("file:")) {
    process.env.DATABASE_URL = "postgresql://siteforge@127.0.0.1:5433/siteforge";
  }
  const { PrismaClient } = await import("../src/generated/prisma/client");
  const { PrismaPg } = await import("@prisma/adapter-pg");
  pdb = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

  // ---------- setup ----------
  const login = await admin("POST", "/api/auth/login", { email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  check("admin login", login.status === 200, login.status);

  setScript({ registerUsdCents: 1200, renewUsdCents: 1400, tlds: ["test", "com", "io"] });

  const enable = await admin("PUT", "/api/admin/domain-settings", { domainProvider: "stub", domainMarkupPct: 15 });
  check("A. admin enables stub provider", enable.status === 200, JSON.stringify(enable.json ?? {}));

  const settingsCheck = await admin("GET", "/api/admin/domain-settings");
  check("A2. providerOk probe true", settingsCheck.json?.providerOk === true, JSON.stringify(settingsCheck.json?.providerError ?? ""));

  await registerUser(makeApi(aJar), `doma${stamp}@e2e.test`);
  await registerUser(makeApi(bJar), `domb${stamp}@e2e.test`);
  const a = makeApi(aJar);
  const b = makeApi(bJar);

  const contact = {
    firstName: "A", lastName: "User", email: `doma${stamp}@e2e.test`, phone: "+49 30 123456",
    address1: "Street 1", city: "Berlin", zip: "10115", country: "DE",
  };

  // ---------- B. happy path ----------
  setScript({ registerUsdCents: 1200, renewUsdCents: 1400, tlds: ["test", "com", "io"], registrationStatuses: ["completed"] });
  // Audit B8: registrar-side auto-renew bills the PLATFORM's payment method
  // with no customer financing mechanism → refused (DOMAIN_AUTORENEW_NO_FINANCING).
  const blocked = await a("POST", "/api/domains/purchase", {
    name: `blocked-${stamp}.test`, years: 1, acceptTerms: true, contact, autoRenew: true,
  });
  check("B0. autoRenew=true refused (no financing mechanism)", blocked.status === 409 && blocked.json?.code === "DOMAIN_AUTORENEW_NO_FINANCING", JSON.stringify(blocked.json ?? blocked.status));

  const buy = await a("POST", "/api/domains/purchase", {
    name: `happy-${stamp}.test`, years: 1, acceptTerms: true, contact, autoRenew: false,
  });
  check("B. purchase starts (instant mock settle)", buy.status === 200 && buy.json?.mode === "instant", JSON.stringify(buy.json ?? buy.status));

  const asset = await waitFor(async () => {
    const list = await a("GET", "/api/domains");
    const rows = list.json?.domains ?? [];
    return rows.find((d) => d.name === `happy-${stamp}.test` && d.status === "ACTIVE") ?? null;
  }, { label: "asset ACTIVE" });
  check("B2. asset reaches ACTIVE via REGISTER job", Boolean(asset));
  if (asset) {
    const cv = await a("GET", `/api/domains/${asset.id}/contact-verification`);
    check("B3. contact verification reachable (stub: verified)", cv.status === 200 && cv.json?.verified === true, JSON.stringify(cv.json ?? cv.status));
  }

  // ---------- C. duplicate prevention ----------
  setScript({ registerUsdCents: 1200, renewUsdCents: 1400, tlds: ["test", "com", "io"], registrationStatuses: ["pending"] });
  const buyPending = await a("POST", "/api/domains/purchase", {
    name: `dupe-${stamp}.test`, years: 1, acceptTerms: true, contact,
  });
  check("C. first order submitted (stays pending)", buyPending.status === 200);
  await sleep(1500); // let the worker submit
  const dupSame = await a("POST", "/api/domains/purchase", { name: `dupe-${stamp}.test`, years: 1, acceptTerms: true, contact });
  check("C2. same customer duplicate rejected", dupSame.status === 409, `${dupSame.status} ${JSON.stringify(dupSame.json ?? {})}`);
  const dupOther = await b("POST", "/api/domains/purchase", { name: `dupe-${stamp}.test`, years: 1, acceptTerms: true, contact: { ...contact, email: `domb${stamp}@e2e.test` } });
  check("C3. second customer rejected for the same name", dupOther.status === 409, `${dupOther.status}`);

  // ---------- D. unknown state never re-sent ----------
  const ordersNow = await admin("GET", "/api/admin/domains/orders?status=SUBMITTED");
  const dupeOrder = (ordersNow.json?.orders ?? []).find((o) => o.name === `dupe-${stamp}.test`);
  check("D. order is SUBMITTED (provider accepted)", Boolean(dupeOrder));
  check("D2. providerOrderId recorded (only queries from here)", Boolean(dupeOrder?.providerOrderId));

  // ---------- E. renewal ----------
  setScript({ registerUsdCents: 1200, renewUsdCents: 1400, tlds: ["test", "com", "io"], registrationStatuses: ["completed"] });
  const renew = await a("POST", `/api/domains/${asset.id}/renew`, { years: 1 });
  check("E. renewal order starts", renew.status === 200, JSON.stringify(renew.json ?? renew.status));
  const renewed = await waitFor(async () => {
    const detail = await a("GET", `/api/domains/${asset.id}`);
    const done = (detail.json?.orders ?? []).some((o) => o.action === "RENEW" && o.status === "COMPLETED");
    return done || null;
  }, { label: "renewal COMPLETED" });
  check("E2. renewal completes (expiresAt extended)", Boolean(renewed));

  setScript({ registerUsdCents: 1200, renewUsdCents: 1400, tlds: ["test", "com", "io"], failRenewWith: "UNAVAILABLE" });
  const renewFail = await a("POST", `/api/domains/${asset.id}/renew`, { years: 1 });
  check("E3. failing renewal order starts", renewFail.status === 200);
  const refundPending = await waitFor(async () => {
    const list = await admin("GET", "/api/admin/domains/orders?status=REFUND_PENDING");
    return (list.json?.orders ?? []).some((o) => o.name === `happy-${stamp}.test`) || null;
  }, { label: "REFUND_PENDING" });
  check("E4. deterministic renew failure → REFUND_PENDING (no lost money)", Boolean(refundPending));
  const refundOrder = (await admin("GET", "/api/admin/domains/orders?status=REFUND_PENDING")).json.orders.find((o) => o.name === `happy-${stamp}.test`);
  const refundMark = await admin("POST", `/api/admin/domains/orders/${refundOrder.id}`, { action: "refund" });
  check("E5. admin marks refunded", refundMark.status === 200, JSON.stringify(refundMark.json ?? refundMark.status));

  // ---------- F. nameservers ----------
  setScript({ tlds: ["test", "com", "io"] });
  const ns = await a("PUT", `/api/domains/${asset.id}/nameservers`, { nameservers: ["ns1.example.net", "ns2.example.net"] });
  check("F. nameservers update", ns.status === 200 && ns.json?.nameservers?.length === 2, JSON.stringify(ns.json ?? ns.status));
  const badNs = await a("PUT", `/api/domains/${asset.id}/nameservers`, { nameservers: ["1.2.3.4"] });
  check("F2. IP nameservers rejected", badNs.status === 400);

  // ---------- G. IDOR ----------
  const idorGet = await b("GET", `/api/domains/${asset.id}`);
  check("G. customer B cannot read customer A's domain", idorGet.status === 403 || idorGet.status === 404, idorGet.status);
  const idorNs = await b("PUT", `/api/domains/${asset.id}/nameservers`, { nameservers: ["ns1.evil.test", "ns2.evil.test"] });
  check("G2. customer B cannot mutate customer A's domain", idorNs.status === 403 || idorNs.status === 404, idorNs.status);
  const bList = await b("GET", "/api/domains");
  check("G3. B's list excludes A's assets", !(bList.json?.domains ?? []).some((d) => d.id === asset.id));

  // ---------- H. payment failure after order creation ----------
  await pdb.setting.update({ where: { id: "system" }, data: { paymentProvider: "zarinpal", zarinpalMerchantId: null } }).catch(async () => {
    await pdb.setting.update({ where: { id: "system" }, data: { paymentProvider: "zarinpal" } });
  });
  const payFail = await a("POST", "/api/domains/purchase", { name: `payfail-${stamp}.test`, years: 1, acceptTerms: true, contact });
  check("H. unconfigured gateway → PAYMENT_NOT_CONFIGURED", payFail.status === 503, `${payFail.status} ${JSON.stringify(payFail.json ?? {})}`);
  const cancelled = await pdb.domainOrder.findFirst({ where: { name: `payfail-${stamp}.test` }, orderBy: { createdAt: "desc" } });
  check("H2. order auto-cancelled (name freed, no stuck PENDING_PAYMENT)", cancelled?.status === "CANCELLED", cancelled?.status);
  await pdb.setting.update({ where: { id: "system" }, data: { paymentProvider: "mock" } });

  // ---------- I. provider misconfig ----------
  await admin("PUT", "/api/admin/domain-settings", { domainProvider: "vercel" });
  const misconfig = await a("POST", "/api/domains/search", { names: [`probe-${stamp}.test`] });
  check("I. missing provider token → DOMAINS_NOT_CONFIGURED (no fallback)", misconfig.status === 503 && misconfig.json?.code === "DOMAINS_NOT_CONFIGURED", `${misconfig.status} ${misconfig.json?.code}`);
  await admin("PUT", "/api/admin/domain-settings", { domainProvider: "stub" });

  // ---------- J. deterministic register failure → refund flow ----------
  setScript({ registerUsdCents: 1200, renewUsdCents: 1400, tlds: ["test", "com", "io"], failRegisterWith: "TLD_UNSUPPORTED" });
  const failBuy = await a("POST", "/api/domains/purchase", { name: `fail-${stamp}.com`, years: 1, acceptTerms: true, contact });
  check("J. purchase accepted (order created)", failBuy.status === 200);
  const refundJ = await waitFor(async () => {
    const list = await admin("GET", "/api/admin/domains/orders?status=REFUND_PENDING");
    return (list.json?.orders ?? []).some((o) => o.name === `fail-${stamp}.com`) || null;
  }, { label: "J refund pending" });
  check("J2. deterministic provider failure → REFUND_PENDING", Boolean(refundJ));

  // ---------- K. reconciliation ----------
  setScript({ registerUsdCents: 1200, renewUsdCents: 1400, tlds: ["test", "com", "io"] });
  const sync = await admin("POST", `/api/admin/domains/${asset.id}/sync`);
  check("K. admin reconciliation runs", sync.status === 200, JSON.stringify(sync.json ?? sync.status));

  console.log(failed === 0 ? "\nALL PASS" : `\n${failed} FAILURES`);
  process.exitCode = failed === 0 ? 0 : 1;
}

main()
  .catch((e) => {
    console.error("e2e crashed:", e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pdb?.$disconnect();
  });
