// End-to-end HTTP + DB acceptance for the FINANCE CORE (phase 1: mock
// provider — the ONLY non-Stripe/Dodo adapter, registered exclusively when
// FINANCE_TEST_ADAPTER=1 and NODE_ENV != production).
//
//   A. admin seeds catalog (wallet.topup presets + a purchasable product)
//   B. wallet top-up: order → mock checkout → decision page → sync settle →
//      ledger credit (ONLY after verified settlement)
//   C. idempotent order creation (same key → same order)
//   D. wallet-only payment: journal, order PAID→COMPLETED, invoice PAID
//   E. split payment: reservation → provider pay → capture (HELD drained)
//   F. insufficient wallet funds → coded 402, no state change
//   G. provider failure → tx FAILED, order stays PENDING_PAYMENT
//   H. webhook ingestion: settle + DUPLICATE delivery acked (idempotent)
//   I. cancelled order + late success → needs_reconciliation (never absorbed)
//   J. IDOR: customer B cannot see or touch customer A's order/invoice
//   K. admin refund → wallet REFUND credit + order REFUNDED
//   L. concurrent wallet double-pay on one order → exactly ONE succeeds
//   M. reconciliation run + printable invoice HTML
//
// Run with the app up (inline worker, FINANCE_TEST_ADAPTER=1, seeded admin):
//   npx tsx scripts/e2e-finance.mjs [baseUrl]

import process from "node:process";
import "dotenv/config";

const BASE = process.argv[2] ?? "http://127.0.0.1:3000";
const stamp = Date.now();
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@siteforge.dev";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "Admin1234!";

let failed = 0;
function check(label, cond, detail) {
  console.log(`${cond ? "PASS" : "FAIL"} — ${label}${detail !== undefined ? ` (${detail})` : ""}`);
  if (!cond) failed += 1;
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
      redirect: "manual",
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
const A = makeApi(aJar);
const B = makeApi(bJar);

async function registerUser(api, email) {
  const res = await api("POST", "/api/auth/register", {
    email,
    password: "UserPass123!",
    name: "E2E Finance User",
  });
  if (res.status !== 200 && res.status !== 409) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.json)}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

  const catRes = await admin("PUT", "/api/admin/finance/catalog", {
    sku: "wallet.topup",
    name: "Wallet top-up",
    category: "wallet-topup",
    provisioningHandler: "wallet_credit",
    prices: [
      { currency: "USD", unitAmountMinor: "1000" },
      { currency: "USD", unitAmountMinor: "2500" },
      { currency: "USD", unitAmountMinor: "10000" },
    ],
  });
  check("admin seeds wallet.topup catalog", catRes.status === 200, JSON.stringify(catRes.json));

  const prodRes = await admin("PUT", "/api/admin/finance/catalog", {
    sku: "ai-credit.small",
    name: "AI credit package (small)",
    category: "ai-credit",
    prices: [{ currency: "USD", unitAmountMinor: "500" }],
  });
  check("admin seeds purchasable product", prodRes.status === 200, JSON.stringify(prodRes.json));

  // Resolve the exact 10-USD preset price row (priceId selection contract).
  const catGet = await admin("GET", "/api/admin/finance/catalog");
  const topupProduct = (catGet.json?.products ?? []).find((p) => p.sku === "wallet.topup");
  const preset10 = (topupProduct?.prices ?? []).find((p) => p.unitAmountMinor === "1000" && p.active);
  check("catalog exposes 10-USD preset", Boolean(preset10?.id), JSON.stringify(topupProduct?.prices));

  const emailA = `fin-a-${stamp}@e2e.test`;
  const emailB = `fin-b-${stamp}@e2e.test`;
  await registerUser(A, emailA);
  await registerUser(B, emailB);
  const aLogin = await A("POST", "/api/auth/login", { email: emailA, password: "UserPass123!" });
  const bLogin = await B("POST", "/api/auth/login", { email: emailB, password: "UserPass123!" });
  check("customer A login", aLogin.status === 200, aLogin.status);
  check("customer B login", bLogin.status === 200, bLogin.status);

  async function walletOf(api) {
    const res = await api("GET", "/api/billing/v2/wallet");
    return res.json;
  }

  async function confirmMock(txId, decision) {
    // The mock decision endpoint takes form data and redirects (303).
    const res = await fetch(`${BASE}/api/billing/v2/mock`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ tx: txId, decision }).toString(),
      redirect: "manual",
    });
    return res.status;
  }

  // ---------- B. wallet top-up (10 USD via explicit priceId) ----------
  const topupOrder = await A("POST", "/api/billing/v2/orders", {
    items: [{ sku: "wallet.topup", quantity: 1, priceId: preset10.id }],
    idempotencyKey: `topup-${stamp}-1`,
  });
  check("topup order created", topupOrder.status === 200 && topupOrder.json?.id, JSON.stringify(topupOrder.json));

  const topupCheckout = await A("POST", `/api/billing/v2/orders/${topupOrder.json.id}/checkout`, {
    method: "provider",
    providerKey: "mock",
  });
  check("topup checkout redirect", topupCheckout.status === 200 && topupCheckout.json?.mode === "redirect", JSON.stringify(topupCheckout.json));
  const topupTx = topupCheckout.json.txId;
  const confirmTopup = await confirmMock(topupTx, "pay");
  check("mock gateway decision (pay)", confirmTopup === 303, confirmTopup);

  const topupAmount = topupCheckout.json.redirectUrl.match(/amount=(\d+)/)?.[1] ?? "0";
  let wallet = null;
  for (let i = 0; i < 20 && !wallet; i += 1) {
    await sleep(300);
    const w = await walletOf(A);
    const usd = (w?.wallets ?? []).find((x) => x.currency === "USD");
    if (usd && usd.available.CASH === topupAmount) wallet = usd;
  }
  check(`wallet credited ${topupAmount} minor after verified settlement`, wallet?.available.CASH === topupAmount, JSON.stringify(wallet));
  check("no funds held", wallet?.held === "0", JSON.stringify(wallet));
  check("held invariant consistent", wallet?.consistent === true);

  // ---------- C. idempotent order creation ----------
  const dup = await A("POST", "/api/billing/v2/orders", {
    items: [{ sku: "ai-credit.small", quantity: 1 }],
    currency: "USD",
    idempotencyKey: `ord-${stamp}-dup`,
  });
  const dup2 = await A("POST", "/api/billing/v2/orders", {
    items: [{ sku: "ai-credit.small", quantity: 1 }],
    currency: "USD",
    idempotencyKey: `ord-${stamp}-dup`,
  });
  check("idempotency: same key → same order", dup.json?.id === dup2.json?.id, `${dup.json?.id} vs ${dup2.json?.id}`);

  // ---------- D. wallet-only payment (5 USD) ----------
  const walletOrder = dup.json.id;
  const walletPay = await A("POST", `/api/billing/v2/orders/${walletOrder}/checkout`, { method: "wallet" });
  check("wallet payment settles instantly", walletPay.status === 200 && walletPay.json?.mode === "paid", JSON.stringify(walletPay.json));
  await sleep(500); // provisioning runs post-commit
  const walletOrderDetail = await A("GET", `/api/billing/v2/orders/${walletOrder}`);
  check("order COMPLETED after wallet payment", walletOrderDetail.json?.order?.status === "COMPLETED", walletOrderDetail.json?.order?.status);
  check("order paid 500 minor", walletOrderDetail.json?.order?.paidMinor === "500");
  const cashBeforeWalletPay = BigInt(topupAmount);
  wallet = await walletOf(A);
  const usdAfterWalletPay = (wallet?.wallets ?? []).find((x) => x.currency === "USD");
  check("wallet debited exactly the order total", usdAfterWalletPay?.available.CASH === (cashBeforeWalletPay - 500n).toString(), JSON.stringify(usdAfterWalletPay));
  const invoiceId = walletOrderDetail.json.order.invoices[0]?.id;
  const invJson = await A("GET", `/api/billing/v2/invoices/${invoiceId}`);
  check("invoice PAID", invJson.json?.invoice?.status === "PAID", invJson.json?.invoice?.status);
  const invHtml = await A("GET", `/api/billing/v2/invoices/${invoiceId}?format=html`);
  check("printable invoice HTML", invHtml.status === 200 && invHtml.text.includes(invJson.json.invoice.invoiceNumber), invHtml.status);

  // ---------- E. split payment (8 USD: 3 wallet + 5 provider) ----------
  const splitOrder = await A("POST", "/api/billing/v2/orders", {
    items: [{ sku: "ai-credit.small", quantity: 1 }, { sku: "ai-credit.small", quantity: 1 }],
    currency: "USD",
    idempotencyKey: `ord-${stamp}-split`,
  });
  const splitCheckout = await A("POST", `/api/billing/v2/orders/${splitOrder.json.id}/checkout`, {
    method: "split",
    providerKey: "mock",
    walletPortionMinor: "300",
  });
  check("split checkout started", splitCheckout.status === 200 && splitCheckout.json?.mode === "redirect", JSON.stringify(splitCheckout.json));
  const preSplitCash = (BigInt(topupAmount) - 500n).toString();
  wallet = await walletOf(A);
  const usdSplitHeld = (wallet?.wallets ?? []).find((x) => x.currency === "USD");
  check("split reserves 300 minor (HELD)", usdSplitHeld?.held === "300", JSON.stringify(usdSplitHeld));
  check("split available reduced by the reservation", usdSplitHeld?.available.CASH === (BigInt(preSplitCash) - 300n).toString(), JSON.stringify(usdSplitHeld));
  const splitTx = splitCheckout.json.txId;
  await confirmMock(splitTx, "pay");
  let splitDone = null;
  for (let i = 0; i < 20 && !splitDone; i += 1) {
    await sleep(300);
    const d = await A("GET", `/api/billing/v2/orders/${splitOrder.json.id}`);
    if (d.json?.order?.status === "COMPLETED") splitDone = d.json.order;
  }
  check("split order COMPLETED (provider + wallet captured)", splitDone?.paymentStatus === "PAID" && splitDone?.paidMinor === "1000", `${splitDone?.paymentStatus}/${splitDone?.paidMinor}`);
  wallet = await walletOf(A);
  const usdAfterSplit = (wallet?.wallets ?? []).find((x) => x.currency === "USD");
  check("split capture drains HELD to 0 (cash untouched by capture)", usdAfterSplit?.held === "0" && usdAfterSplit?.available.CASH === (BigInt(preSplitCash) - 300n).toString(), JSON.stringify(usdAfterSplit));

  // ---------- F. insufficient funds ----------
  const bigOrder = await A("POST", "/api/billing/v2/orders", {
    items: [{ sku: "ai-credit.small", quantity: 4 }],
    currency: "USD",
    idempotencyKey: `ord-${stamp}-big`,
  });
  const bigPay = await A("POST", `/api/billing/v2/orders/${bigOrder.json.id}/checkout`, { method: "wallet" });
  check("insufficient wallet → coded 402", bigPay.status === 402, bigPay.status);

  // ---------- G. provider failure ----------
  const failOrder = await A("POST", "/api/billing/v2/orders", {
    items: [{ sku: "ai-credit.small", quantity: 1 }],
    currency: "USD",
    idempotencyKey: `ord-${stamp}-fail`,
  });
  const failCheckout = await A("POST", `/api/billing/v2/orders/${failOrder.json.id}/checkout`, { method: "provider", providerKey: "mock" });
  check("fail-order checkout started", failCheckout.status === 200, JSON.stringify(failCheckout.json));
  await confirmMock(failCheckout.json.txId, "fail");
  await sleep(500);
  const failDetail = await A("GET", `/api/billing/v2/orders/${failOrder.json.id}`);
  const failTx = failDetail.json.order.transactions[0];
  check("failed payment → tx FAILED", failTx?.status === "FAILED", failTx?.status);
  check("order stays PENDING_PAYMENT (money untouched)", failDetail.json.order.status === "PENDING_PAYMENT", failDetail.json.order.status);
  wallet = await walletOf(A);
  const usdAfterFail = (wallet?.wallets ?? []).find((x) => x.currency === "USD");
  check("wallet unchanged after provider failure", usdAfterFail?.available.CASH === (BigInt(preSplitCash) - 300n).toString(), JSON.stringify(usdAfterFail));

  // ---------- H. webhook ingestion + duplicate ----------
  const hookOrder = await A("POST", "/api/billing/v2/orders", {
    items: [{ sku: "ai-credit.small", quantity: 1 }],
    currency: "USD",
    idempotencyKey: `ord-${stamp}-hook`,
  });
  const hookCheckout = await A("POST", `/api/billing/v2/orders/${hookOrder.json.id}/checkout`, { method: "provider", providerKey: "mock" });
  const hookTx = hookCheckout.json.txId;
  const hookBody = JSON.stringify({
    eventId: `evt-e2e-${stamp}`,
    type: "mock.payment",
    outcome: "succeed",
    txId: hookTx,
    providerRef: `mock_${hookTx}`,
    amountMinor: "500",
    currency: "USD",
  });
  const hookRes = await fetch(`${BASE}/api/webhooks/payments/mock`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: hookBody,
  });
  const hookJson = await hookRes.json();
  check("webhook settles payment", hookRes.status === 200 && (hookJson.handled === "settled" || hookJson.handled === "already_settled"), JSON.stringify(hookJson));
  const hookDup = await fetch(`${BASE}/api/webhooks/payments/mock`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: hookBody,
  });
  const hookDupJson = await hookDup.json();
  check("duplicate webhook acked, not reprocessed", hookDup.status === 200 && hookDupJson.duplicate === true, JSON.stringify(hookDupJson));
  const hookDetail = await A("GET", `/api/billing/v2/orders/${hookOrder.json.id}`);
  check("webhook order paid exactly once", hookDetail.json.order.paidMinor === "500", hookDetail.json.order.paidMinor);

  // ---------- I. cancelled order + late success → reconciliation ----------
  const lateOrder = await A("POST", "/api/billing/v2/orders", {
    items: [{ sku: "ai-credit.small", quantity: 1 }],
    currency: "USD",
    idempotencyKey: `ord-${stamp}-late`,
  });
  const lateCheckout = await A("POST", `/api/billing/v2/orders/${lateOrder.json.id}/checkout`, { method: "provider", providerKey: "mock" });
  const cancelRes = await A("POST", `/api/billing/v2/orders/${lateOrder.json.id}/cancel`);
  check("customer cancels pending order", cancelRes.status === 200, cancelRes.status);
  const lateBody = JSON.stringify({
    eventId: `evt-late-${stamp}`,
    type: "mock.payment",
    outcome: "succeed",
    txId: lateCheckout.json.txId,
    amountMinor: "500",
    currency: "USD",
  });
  const lateRes = await fetch(`${BASE}/api/webhooks/payments/mock`, { method: "POST", headers: { "Content-Type": "application/json" }, body: lateBody });
  const lateJson = await lateRes.json();
  check("late success for CANCELLED order → needs_reconciliation", lateJson.handled === "needs_reconciliation", JSON.stringify(lateJson));
  const lateDetail = await A("GET", `/api/billing/v2/orders/${lateOrder.json.id}`);
  check("cancelled order NOT silently paid", lateDetail.json.order.status === "CANCELLED" && lateDetail.json.order.paidMinor === "0", lateDetail.json.order.status);

  // ---------- J. IDOR ----------
  const idorRead = await B("GET", `/api/billing/v2/orders/${walletOrder}`);
  check("IDOR: B cannot read A's order", idorRead.status === 403, idorRead.status);
  const idorCheckout = await B("POST", `/api/billing/v2/orders/${walletOrder}/checkout`, { method: "wallet" });
  check("IDOR: B cannot pay A's order", idorCheckout.status === 403, idorCheckout.status);
  const idorInvoice = await B("GET", `/api/billing/v2/invoices/${invoiceId}`);
  check("IDOR: B cannot read A's invoice (403/404 — no enumeration)", idorInvoice.status === 403 || idorInvoice.status === 404, idorInvoice.status);
  const idorWallet = await B("GET", `/api/billing/v2/wallet`);
  check("IDOR: B sees only own wallet", !(idorWallet.json?.wallets ?? []).some((w) => w.currency === "USD" && w.available.CASH !== "0"), JSON.stringify(idorWallet.json?.wallets));

  // ---------- K. admin refund → wallet ----------
  const refundRes = await admin("POST", "/api/admin/finance/refunds", {
    txId: hookTx,
    destination: "WALLET",
    reason: "e2e: customer requested refund",
  });
  check("admin refund to wallet", refundRes.status === 200 && refundRes.json?.status === "SUCCEEDED", JSON.stringify(refundRes.json));
  wallet = await walletOf(A);
  const usdAfterRefund = (wallet?.wallets ?? []).find((x) => x.currency === "USD");
  check("refund credited as REFUND kind (+500)", usdAfterRefund?.available.REFUND === "500", JSON.stringify(usdAfterRefund));
  const refundedOrder = await A("GET", `/api/billing/v2/orders/${hookOrder.json.id}`);
  check("order REFUNDED after full refund", refundedOrder.json.order.status === "REFUNDED", refundedOrder.json.order.status);

  const overRefund = await admin("POST", "/api/admin/finance/refunds", {
    txId: hookTx,
    destination: "WALLET",
    reason: "e2e: must be refused",
  });
  check("over-refund refused (nothing left to refund → 400)", overRefund.status === 400, overRefund.status);

  // ---------- L. concurrent wallet double-pay ----------
  const raceOrder = await A("POST", "/api/billing/v2/orders", {
    items: [{ sku: "ai-credit.small", quantity: 1 }],
    currency: "USD",
    idempotencyKey: `ord-${stamp}-race`,
  });
  const [race1, race2] = await Promise.all([
    A("POST", `/api/billing/v2/orders/${raceOrder.json.id}/checkout`, { method: "wallet" }),
    A("POST", `/api/billing/v2/orders/${raceOrder.json.id}/checkout`, { method: "wallet" }),
  ]);
  const successes = [race1, race2].filter((r) => r.status === 200).length;
  check("concurrent double-pay: exactly ONE succeeds", successes === 1, `${race1.status}/${race2.status}`);
  const raceDetail = await A("GET", `/api/billing/v2/orders/${raceOrder.json.id}`);
  check("race order paid exactly once (500 minor)", raceDetail.json.order.paidMinor === "500", raceDetail.json.order.paidMinor);

  // ---------- N. concurrent refund race (advisory lock + bound) ----------
  const refundRaceOrder = await A("POST", "/api/billing/v2/orders", {
    items: [{ sku: "ai-credit.small", quantity: 1 }],
    currency: "USD",
    idempotencyKey: `ord-${stamp}-refrace`,
  });
  const refundRaceCheckout = await A("POST", `/api/billing/v2/orders/${refundRaceOrder.json.id}/checkout`, { method: "provider", providerKey: "mock" });
  const refundRaceTx = refundRaceCheckout.json.txId;
  const refundRaceHook = await fetch(`${BASE}/api/webhooks/payments/mock`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      eventId: `evt-e2e-refrace-${stamp}`,
      type: "mock.payment",
      outcome: "succeed",
      txId: refundRaceTx,
      providerRef: `mock_${refundRaceTx}`,
      amountMinor: "500",
      currency: "USD",
    }),
  });
  const refundRaceHookJson = await refundRaceHook.json();
  check("refund-race payment settled", refundRaceHook.status === 200 && refundRaceHookJson.handled === "settled", JSON.stringify(refundRaceHookJson));
  const [rref1, rref2] = await Promise.all([
    admin("POST", "/api/admin/finance/refunds", { txId: refundRaceTx, destination: "WALLET", reason: "e2e race A" }),
    admin("POST", "/api/admin/finance/refunds", { txId: refundRaceTx, destination: "WALLET", reason: "e2e race B" }),
  ]);
  const refundSuccesses = [rref1, rref2].filter((r) => r.status === 200).length;
  check("concurrent double-refund: exactly ONE succeeds", refundSuccesses === 1, `${rref1.status}/${rref2.status}`);
  const refundRows = await pdb.refundRecord.findMany({ where: { txId: refundRaceTx, status: "SUCCEEDED" }, select: { amountMinor: true } });
  check("refund race: exactly ONE SUCCEEDED record", refundRows.length === 1 && refundRows[0].amountMinor === 500n, JSON.stringify(refundRows.map((r) => r.amountMinor.toString())));
  const refundRaceDetail = await A("GET", `/api/billing/v2/orders/${refundRaceOrder.json.id}`);
  check("refund race: order refunded exactly once (500)", refundRaceDetail.json.order.refundedMinor === "500", refundRaceDetail.json.order.refundedMinor);

  // ---------- M. reconciliation + admin surfaces ----------
  const recon = await admin("GET", "/api/admin/finance/reconciliation");
  check("reconciliation runs", recon.status === 200 && Array.isArray(recon.json?.findings), recon.status);
  const critical = (recon.json?.findings ?? []).filter((f) => f.severity === "critical");
  check("no critical differences after the clean flows", critical.length === 0, JSON.stringify(critical.slice(0, 3)));

  const overview = await admin("GET", "/api/admin/finance/overview");
  check("admin overview metrics", overview.status === 200 && Array.isArray(overview.json?.revenueByCurrency), overview.status);

  const providers = await admin("GET", "/api/admin/finance/providers");
  check("provider configs listable", providers.status === 200 && Array.isArray(providers.json?.providers), providers.status);

  const events = await admin("GET", "/api/admin/finance/payments");
  check("webhook inbox listable", events.status === 200 && Array.isArray(events.json?.events), events.status);

  const ordersList = await admin("GET", "/api/admin/finance/orders");
  check("admin order fleet listable", ordersList.status === 200 && Array.isArray(ordersList.json?.orders), ordersList.status);

  // ---------- summary ----------
  console.log(failed === 0 ? "\nALL CHECKS PASSED" : `\n${failed} CHECK(S) FAILED`);
  process.exitCode = failed === 0 ? 0 : 1;
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => {
    pdb?.$disconnect?.();
  });
