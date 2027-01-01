// Secret box (AES-256-GCM) — credentials at rest + masking; document
// numbering formatting; Stripe webhook payload classification.

import { test } from "node:test";
import assert from "node:assert/strict";
import { encryptSecret, decryptSecret, encryptJson, decryptJson, maskSecret } from "../../src/lib/secret-box";
import { formatNumber, nextNumberPreview } from "../../src/modules/finance/numbering";
import { mapStripeEvent } from "../../src/modules/finance/adapters/stripe";

test("secret box: encrypt/decrypt roundtrip (authenticated)", () => {
  process.env.FINANCE_ENCRYPTION_KEY = process.env.FINANCE_ENCRYPTION_KEY ?? "0123456789abcdef0123456789abcdef";
  const blob = encryptSecret("sk_live_super_secret");
  assert.match(blob, /^v1:/);
  assert.equal(decryptSecret(blob), "sk_live_super_secret");
  // Tamper with ciphertext → auth tag fails.
  const parts = blob.split(":");
  const tampered = `v1:${parts[1]}:${Buffer.from("garbage!").toString("base64")}:${parts[3]}`;
  assert.throws(() => decryptSecret(tampered));
});

test("secret box: JSON helper + unique IVs per call", () => {
  const a = encryptJson({ apiKey: "k1" });
  const b = encryptJson({ apiKey: "k1" });
  assert.notEqual(a, b, "random IV must differ per encryption");
  assert.deepEqual(decryptJson(a), { apiKey: "k1" });
});

test("maskSecret: never returns the secret", () => {
  assert.equal(maskSecret("sk_live_abcdef1234"), "••••••••1234");
  assert.equal(maskSecret("abc"), "••••");
  assert.equal(maskSecret(null), null);
  assert.equal(maskSecret(undefined), null);
  const masked = maskSecret("sk_live_abcdef1234");
  assert.ok(!masked!.includes("abcdef"), "secret body must not leak");
});

test("numbering: deterministic format + preview", () => {
  const t0 = new Date("2026-03-05T00:00:00Z");
  assert.equal(formatNumber("INV", 42, 6, t0), "INV-2026-000042");
  // Preview is date-pinned so the suite stays green across year boundaries.
  assert.equal(nextNumberPreview({ prefix: "SO", lastValue: 9, padding: 6 }, t0), "SO-2026-000010");
});

test("stripe payload classification (post-verification mapper)", () => {
  const mk = (type: string, object: Record<string, unknown>) =>
    mapStripeEvent({ id: "evt_x", type, created: 1700000000, data: { object } });

  const paidSession = mk("checkout.session.completed", {
    id: "cs_1", payment_status: "paid", amount_total: 1500, currency: "usd", metadata: { txId: "t1" },
  });
  assert.equal(paidSession.outcome, "payment_succeeded");
  assert.equal(paidSession.status, "succeeded");

  const asyncPending = mk("checkout.session.completed", { id: "cs_2", payment_status: "unpaid" });
  assert.equal(asyncPending.outcome, "informational", "async methods wait for async_payment_* events");
  assert.equal(asyncPending.status, "processing");

  const asyncFailed = mk("checkout.session.async_payment_failed", {});
  assert.equal(asyncFailed.outcome, "payment_failed");

  const intent = mk("payment_intent.succeeded", { id: "pi_1", amount: 2500, currency: "eur" });
  assert.equal(intent.outcome, "payment_succeeded");

  const refund = mk("charge.refunded", { id: "ch_1", refunds: { data: [{ id: "re_1" }] } });
  assert.equal(refund.outcome, "refund_updated");
  assert.match(JSON.stringify(refund.raw), /re_1/);

  const unknown = mk("payout.created", {});
  assert.equal(unknown.outcome, "informational");
});
