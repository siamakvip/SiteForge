// Webhook signature verification — REAL crypto against the OFFICIAL schemes
// (Stripe constructEvent / Dodo standard-webhooks unwrap), plus tamper
// rejection. If signature verification is broken, everything else is theater.

import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import Stripe from "stripe";
import DodoPayments from "dodopayments";
import { StripeAdapter } from "../../src/modules/finance/adapters/stripe";
import { DodoAdapter } from "../../src/modules/finance/adapters/dodo";

function stripeSignature(secret: string, body: string, timestamp: number): string {
  const signedPayload = `${timestamp}.${body}`;
  const v1 = createHmac("sha256", secret).update(signedPayload).digest("hex");
  return `t=${timestamp},v1=${v1}`;
}

function stripeEventPayload(id: string, type: string): string {
  return JSON.stringify({
    id,
    type,
    created: Math.floor(Date.now() / 1000),
    data: { object: { id: "cs_test_1", payment_status: "paid", amount_total: 2500, currency: "usd", metadata: { txId: "tx-1", orderId: "ord-1" } } },
  });
}

test("stripe adapter: valid signature verifies and normalizes (checkout.session.completed/paid → succeeded)", async () => {
  const secret = "whsec_test_secret";
  const body = stripeEventPayload("evt_1", "checkout.session.completed");
  const headers = { "stripe-signature": stripeSignature(secret, body, Math.floor(Date.now() / 1000)) };
  const adapter = new StripeAdapter({ apiKey: "sk_test_placeholder", webhookSecret: secret });
  const event = await adapter.verifyWebhook({ rawBody: body, headers, credentials: { apiKey: "sk_test_placeholder", webhookSecret: secret } });
  assert.equal(event.eventId, "evt_1");
  assert.equal(event.outcome, "payment_succeeded");
  assert.equal(event.status, "succeeded");
  assert.equal(event.txId, "tx-1");
  assert.equal(event.amountMinor, 2500n);
  assert.equal(event.currency, "USD");
  assert.equal(event.providerRef, "cs_test_1");
});

test("stripe adapter: TAMPERED body → signature rejection", async () => {
  const secret = "whsec_test_secret";
  const body = stripeEventPayload("evt_2", "checkout.session.completed");
  const headers = { "stripe-signature": stripeSignature(secret, body, Math.floor(Date.now() / 1000)) };
  const adapter = new StripeAdapter({ apiKey: "sk_test_placeholder", webhookSecret: secret });
  await assert.rejects(
    () => adapter.verifyWebhook({ rawBody: body.replace("paid", "unpaid"), headers, credentials: { webhookSecret: secret } }),
    /signature/i
  );
});

test("stripe adapter: WRONG secret → rejection", async () => {
  const body = stripeEventPayload("evt_3", "payment_intent.succeeded");
  const headers = { "stripe-signature": stripeSignature("whsec_attacker", body, Math.floor(Date.now() / 1000)) };
  const adapter = new StripeAdapter({ apiKey: "sk_test_placeholder", webhookSecret: "whsec_real" });
  await assert.rejects(
    () => adapter.verifyWebhook({ rawBody: body, headers, credentials: { webhookSecret: "whsec_real" } }),
    /signature/i
  );
});

test("stripe adapter: STALE timestamp (outside 5-min tolerance) → rejection", async () => {
  const secret = "whsec_test_secret";
  const body = stripeEventPayload("evt_4", "checkout.session.completed");
  const old = Math.floor(Date.now() / 1000) - 3600;
  const headers = { "stripe-signature": stripeSignature(secret, body, old) };
  const adapter = new StripeAdapter({ apiKey: "sk_test_placeholder", webhookSecret: secret });
  await assert.rejects(
    () => adapter.verifyWebhook({ rawBody: body, headers, credentials: { webhookSecret: secret } }),
    /tolerance|timestamp/i
  );
});

test("stripe adapter: missing webhook secret → coded CONFIG failure, no verify", async () => {
  const adapter = new StripeAdapter({ apiKey: "sk_test_placeholder", webhookSecret: undefined });
  await assert.rejects(
    () => adapter.verifyWebhook({ rawBody: "{}", headers: {}, credentials: {} }),
    /webhookSecret/
  );
});

// ---- Dodo (Standard Webhooks spec) ----

function dodoSignature(secretB64: string, id: string, timestamp: number, body: string): string {
  const key = Buffer.from(secretB64, "base64");
  const signedContent = `${id}.${timestamp}.${body}`;
  const sig = createHmac("sha256", key).update(signedContent).digest("base64");
  return `v1,${sig}`;
}

function dodoEventBody(type: string): string {
  return JSON.stringify({
    type,
    timestamp: new Date().toISOString(),
    data: { payment_id: "pay_123", total_amount: 4900, currency: "USD", status: "succeeded", metadata: { txId: "tx-9" } },
  });
}

test("dodo adapter: valid standard-webhooks signature verifies (payment.succeeded)", async () => {
  // 32 random bytes, base64 — mirrors the whsec_* key material.
  const secretB64 = Buffer.from("0123456789abcdef0123456789abcdef").toString("base64");
  const body = dodoEventBody("payment.succeeded");
  const id = "whmsg_1";
  const timestamp = Math.floor(Date.now() / 1000);
  const headers = {
    "webhook-id": id,
    "webhook-timestamp": String(timestamp),
    "webhook-signature": dodoSignature(secretB64, id, timestamp, body),
  };
  const verifier = new DodoPayments({ bearerToken: "dodo_test_placeholder", webhookKey: `whsec_${secretB64}` });
  const adapter = new DodoAdapter(
    { apiKey: "dodo_test_placeholder", webhookKey: `whsec_${secretB64}` },
    { mode: "test", resolveProduct: async () => "pdt_x" }
  );
  const event = await adapter.verifyWebhook({
    rawBody: body,
    headers,
    credentials: { apiKey: "dodo_test_placeholder", webhookKey: `whsec_${secretB64}` },
  });
  assert.equal(event.eventId, id);
  assert.equal(event.outcome, "payment_succeeded");
  assert.equal(event.status, "succeeded");
  assert.equal(event.txId, "tx-9");
  assert.equal(event.amountMinor, 4900n);
  assert.equal(event.providerPaymentRef, "pay_123");
  void verifier;
});

test("dodo adapter: TAMPERED body → unwrap rejects", async () => {
  const secretB64 = Buffer.from("0123456789abcdef0123456789abcdef").toString("base64");
  const body = dodoEventBody("payment.failed");
  const id = "whmsg_2";
  const timestamp = Math.floor(Date.now() / 1000);
  const headers = {
    "webhook-id": id,
    "webhook-timestamp": String(timestamp),
    "webhook-signature": dodoSignature(secretB64, id, timestamp, body),
  };
  const adapter = new DodoAdapter(
    { apiKey: "dodo_test_placeholder", webhookKey: `whsec_${secretB64}` },
    { mode: "test", resolveProduct: async () => "pdt_x" }
  );
  await assert.rejects(
    () => adapter.verifyWebhook({ rawBody: body.replace("failed", "succeeded"), headers, credentials: { webhookKey: `whsec_${secretB64}` } }),
    /invalid|signature/i
  );
});

test("dodo adapter: refund event classification", async () => {
  const secretB64 = Buffer.from("fedcba9876543210fedcba9876543210").toString("base64");
  const body = JSON.stringify({
    type: "refund.succeeded",
    timestamp: new Date().toISOString(),
    data: { refund_id: "ref_1", payment_id: "pay_9", amount: 2500, currency: "USD" },
  });
  const id = "whmsg_3";
  const timestamp = Math.floor(Date.now() / 1000);
  const headers = {
    "webhook-id": id,
    "webhook-timestamp": String(timestamp),
    "webhook-signature": dodoSignature(secretB64, id, timestamp, body),
  };
  const adapter = new DodoAdapter(
    { apiKey: "dodo_test_placeholder", webhookKey: `whsec_${secretB64}` },
    { mode: "test", resolveProduct: async () => "pdt_x" }
  );
  const event = await adapter.verifyWebhook({ rawBody: body, headers, credentials: { webhookKey: `whsec_${secretB64}` } });
  assert.equal(event.outcome, "refund_updated");
  assert.equal(event.providerPaymentRef, "pay_9");
});

test("dodo status mapping: only definitive states are terminal", () => {
  assert.equal(DodoAdapter.mapStatus("succeeded"), "succeeded");
  assert.equal(DodoAdapter.mapStatus("failed"), "failed");
  assert.equal(DodoAdapter.mapStatus("cancelled"), "cancelled");
  assert.equal(DodoAdapter.mapStatus("processing"), "processing");
  assert.equal(DodoAdapter.mapStatus("requires_action"), "pending");
  assert.equal(DodoAdapter.mapStatus("partially_captured"), "pending");
  assert.equal(DodoAdapter.mapRefundStatus("succeeded"), "succeeded");
  assert.equal(DodoAdapter.mapRefundStatus("review"), "pending");
  assert.equal(DodoAdapter.mapRefundStatus(undefined), "pending");
});
