// Financial state machines (spec §4/§5/§6) — the transition tables are the
// ONLY legal way documents move; these tests lock them.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canTransition,
  assertTransition,
  deriveOrderPaymentStatus,
  applyInvoicePayment,
  assertRefundAllowed,
} from "../../src/modules/finance/state";

test("order machine: happy path + refund path", () => {
  assert.equal(canTransition("order", "PENDING_PAYMENT", "PAID"), true);
  assert.equal(canTransition("order", "PAID", "PROCESSING"), true);
  assert.equal(canTransition("order", "PROCESSING", "COMPLETED"), true);
  assert.equal(canTransition("order", "COMPLETED", "PARTIALLY_REFUNDED"), true);
  assert.equal(canTransition("order", "PARTIALLY_REFUNDED", "REFUNDED"), true);
  assert.equal(canTransition("order", "COMPLETED", "PENDING_PAYMENT"), false, "no un-paying");
  assert.equal(canTransition("order", "REFUNDED", "PAID"), false, "terminal is terminal");
  assert.equal(canTransition("order", "CANCELLED", "PAID"), false);
});

test("order machine: payment alone never completes a provisioning order", () => {
  // PAID is the post-payment state; COMPLETED requires fulfillment.
  assert.equal(canTransition("order", "PENDING_PAYMENT", "COMPLETED"), false);
});

test("invoice machine: DRAFT editable only; finalize → OPEN; void path", () => {
  assert.equal(canTransition("invoice", "DRAFT", "OPEN"), true);
  assert.equal(canTransition("invoice", "DRAFT", "PAID"), false);
  assert.equal(canTransition("invoice", "OPEN", "PARTIALLY_PAID"), true);
  assert.equal(canTransition("invoice", "PARTIALLY_PAID", "PAID"), true);
  assert.equal(canTransition("invoice", "OPEN", "PAST_DUE"), true);
  assert.equal(canTransition("invoice", "PAID", "OPEN"), false, "finalized = immutable");
  assert.equal(canTransition("invoice", "PAID", "VOID"), false);
  assert.equal(canTransition("invoice", "VOID", "OPEN"), false);
});

test("payment machine: PENDING → terminal; no resurrection", () => {
  assert.equal(canTransition("payment", "PENDING", "SUCCEEDED"), true);
  assert.equal(canTransition("payment", "PENDING", "EXPIRED"), true);
  assert.equal(canTransition("payment", "PROCESSING", "FAILED"), true);
  assert.equal(canTransition("payment", "SUCCEEDED", "FAILED"), false);
  assert.equal(canTransition("payment", "CANCELLED", "SUCCEEDED"), false, "webhook cannot resurrect");
  assert.equal(canTransition("payment", "EXPIRED", "SUCCEEDED"), false);
});

test("deriveOrderPaymentStatus: unpaid → partial → paid → refunded", () => {
  assert.equal(deriveOrderPaymentStatus(1000n, 0n, 0n), "UNPAID");
  assert.equal(deriveOrderPaymentStatus(1000n, 400n, 0n), "PARTIALLY_PAID");
  assert.equal(deriveOrderPaymentStatus(1000n, 1000n, 0n), "PAID");
  assert.equal(deriveOrderPaymentStatus(1000n, 1000n, 300n), "PARTIALLY_REFUNDED");
  assert.equal(deriveOrderPaymentStatus(1000n, 1000n, 1000n), "REFUNDED");
});

test("applyInvoicePayment: exact + partial + overpayment refusal", () => {
  assert.deepEqual(applyInvoicePayment(1000n, 0n, 1000n), { paidMinor: 1000n, remainingMinor: 0n, status: "PAID" });
  assert.deepEqual(applyInvoicePayment(1000n, 300n, 200n), { paidMinor: 500n, remainingMinor: 500n, status: "PARTIALLY_PAID" });
  assert.throws(() => applyInvoicePayment(1000n, 900n, 200n), /MISMATCH/);
  assert.throws(() => applyInvoicePayment(1000n, 0n, 0n), /AMOUNT_ZERO/);
});

test("assertRefundAllowed: never more than the paid remainder", () => {
  assert.equal(assertRefundAllowed(1000n, 0n, 1000n), 1000n);
  assert.equal(assertRefundAllowed(1000n, 400n, 600n), 600n);
  assert.throws(() => assertRefundAllowed(1000n, 400n, 601n), /REFUND_EXCEEDS_PAID/);
  assert.throws(() => assertRefundAllowed(1000n, 0n, 0n), /AMOUNT_ZERO/);
});

test("assertTransition throws coded errors for illegal moves", () => {
  assert.throws(() => assertTransition("order", "CANCELLED", "PAID"), /FIN_TRANSITION_INVALID/);
});
