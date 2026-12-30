// Pricing engine (spec §3/§4) + refund bounds + proration primitives.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  computeLine,
  computeTotals,
  refundableMinor,
  prorateUnusedMinor,
  composeSplit,
  allocateLineDiscount,
  DEFAULT_TAX_BPS,
} from "../../src/modules/finance/pricing";

test("computeLine: gross/discount/tax/total with half-up rounding", () => {
  const l = computeLine({ unitAmountMinor: 1999n, quantity: 3, discountMinor: 997n, taxBps: 1000 }); // 10%
  assert.equal(l.grossMinor, 5997n);
  assert.equal(l.discountMinor, 997n);
  assert.equal(l.taxableMinor, 5000n);
  assert.equal(l.taxMinor, 500n);
  assert.equal(l.totalMinor, 5500n);
});

test("computeLine: half-up on .5 exact (integer math, no float)", () => {
  // taxable 25 → 5% = 1.25 → half-up 1
  assert.equal(computeLine({ unitAmountMinor: 25n, quantity: 1, taxBps: 500 }).taxMinor, 1n);
  // taxable 75 → 5% = 3.75 → 4
  assert.equal(computeLine({ unitAmountMinor: 75n, quantity: 1, taxBps: 500 }).taxMinor, 4n);
});

test("computeLine: rejects discount > gross, bad qty, bad tax bps", () => {
  assert.throws(() => computeLine({ unitAmountMinor: 100n, quantity: 1, discountMinor: 101n }), /DISCOUNT_INVALID/);
  assert.throws(() => computeLine({ unitAmountMinor: 100n, quantity: 0 }), /QUANTITY_INVALID/);
  assert.throws(() => computeLine({ unitAmountMinor: 100n, quantity: 1.5 }), /QUANTITY_INVALID/);
  assert.throws(() => computeLine({ unitAmountMinor: 100n, quantity: 1, taxBps: 10001 }), /TAX_RATE_INVALID/);
  assert.throws(() => computeLine({ unitAmountMinor: -1n, quantity: 1 }), /NEGATIVE/);
});

test("computeTotals: exact sums", () => {
  const totals = computeTotals([
    computeLine({ unitAmountMinor: 1000n, quantity: 2, taxBps: 0 }),
    computeLine({ unitAmountMinor: 500n, quantity: 1, discountMinor: 100n, taxBps: 0 }),
  ]);
  assert.equal(totals.subtotalMinor, 2500n);
  assert.equal(totals.discountMinor, 100n);
  assert.equal(totals.taxMinor, 0n);
  assert.equal(totals.totalMinor, 2400n);
});

test("default tax policy: NOTHING is invented (Phase-3 placeholder)", () => {
  assert.equal(DEFAULT_TAX_BPS, 0);
});

test("refundableMinor + bounds", () => {
  assert.equal(refundableMinor(1000n, 300n), 700n);
  assert.equal(refundableMinor(1000n, 1000n), 0n);
  assert.equal(refundableMinor(1000n, 1200n), 0n); // over-refund defended upstream too
});

test("prorateUnusedMinor: deterministic, half-up", () => {
  assert.equal(prorateUnusedMinor(3000n, 10, 30), 1000n);
  assert.equal(prorateUnusedMinor(1000n, 1, 3), 333n); // 333.33 → 333
  assert.equal(prorateUnusedMinor(1000n, 0, 30), 0n);
  assert.equal(prorateUnusedMinor(1000n, 30, 30), 1000n);
  assert.equal(prorateUnusedMinor(1000n, 10, 0), 0n);
});

test("composeSplit: wallet + provider portions", () => {
  assert.deepEqual(composeSplit(1000n, 300n), { walletMinor: 300n, providerMinor: 700n });
  assert.deepEqual(composeSplit(1000n, 0n), { walletMinor: 0n, providerMinor: 1000n });
  assert.deepEqual(composeSplit(1000n, 1000n), { walletMinor: 1000n, providerMinor: 0n });
  assert.throws(() => composeSplit(1000n, 1001n), /SPLIT_INVALID/);
  assert.throws(() => composeSplit(1000n, -1n), /SPLIT_INVALID/);
});

// ─── promotion discount allocation (0.18.0 — Finance owns the money math) ────

test("allocateLineDiscount: percent applies per eligible line (floor)", () => {
  const lines = [
    { sku: "ai-credit.small", grossMinor: 999n },
    { sku: "wallet.topup", grossMinor: 1000n },
  ];
  // 12.5% = 1250 bps: 999*1250/10000 = 124.875 → 124 (floor); 1000 → 125.
  const out = allocateLineDiscount(lines, { type: "percent", percentBps: 1250 }, null);
  assert.deepEqual(out, [124n, 125n]);
  // Every line discounted below zero is impossible by construction.
  for (let i = 0; i < lines.length; i++) {
    assert.ok(out[i] >= 0n && out[i] <= lines[i].grossMinor);
  }
});

test("allocateLineDiscount: product-scope promotions skip ineligible lines", () => {
  const lines = [
    { sku: "wallet.topup", grossMinor: 2000n },
    { sku: "ai-credit.small", grossMinor: 1000n },
    { sku: "ssl.tls", grossMinor: 3000n },
  ];
  const out = allocateLineDiscount(lines, { type: "percent", percentBps: 1000 }, ["ai-credit.small"]);
  assert.deepEqual(out, [0n, 100n, 0n], "only the ai-credit line is discounted");
});

test("allocateLineDiscount: fixed amount spreads left→right, capped per line", () => {
  const lines = [
    { sku: "a", grossMinor: 700n },
    { sku: "b", grossMinor: 300n },
  ];
  const exact = allocateLineDiscount(lines, { type: "fixed", amountMinor: 1000n }, null);
  assert.deepEqual(exact, [700n, 300n], "exactly the eligible subtotal");
  const over = allocateLineDiscount(lines, { type: "fixed", amountMinor: 500n }, null);
  assert.deepEqual(over, [500n, 0n], "spread consumes the first line first");
  const capped = allocateLineDiscount(lines, { type: "fixed", amountMinor: 900n }, null);
  assert.deepEqual(capped, [700n, 200n], "line 1 capped at its gross, remainder flows on");
  const scoped = allocateLineDiscount(lines, { type: "fixed", amountMinor: 250n }, ["b"]);
  assert.deepEqual(scoped, [0n, 250n], "scope-restricted allocation");
  assert.throws(() => allocateLineDiscount(lines, { type: "fixed", amountMinor: 1001n }, null), /DISCOUNT_INVALID/, "fixed beyond the eligible subtotal is refused (defense in depth)");
  assert.throws(() => allocateLineDiscount(lines, { type: "percent", percentBps: 20000 }, null), /DISCOUNT_INVALID/, "percent above 100% refused");
  assert.throws(() => allocateLineDiscount(lines, { type: "fixed", amountMinor: -5n }, null), /DISCOUNT_INVALID/, "negative fixed refused");
});

test("allocateLineDiscount + computeLine: snapshot stays internally consistent", () => {
  // End-to-end money invariant: subtotal − discount + tax = total, exactly the
  // numbers Finance snapshots on the order and invoice.
  const lines = [
    { sku: "ai-credit.small", unitAmountMinor: 1900n, quantity: 2 },
    { sku: "wallet.topup", unitAmountMinor: 1000n, quantity: 1 },
  ];
  const discounts = allocateLineDiscount(
    lines.map((l) => ({ sku: l.sku, grossMinor: l.unitAmountMinor * BigInt(l.quantity) })),
    { type: "percent", percentBps: 1000 },
    ["ai-credit.small"]
  );
  const computed = lines.map((l, i) =>
    computeLine({ unitAmountMinor: l.unitAmountMinor, quantity: l.quantity, discountMinor: discounts[i], taxBps: 0 })
  );
  const totals = computeTotals(computed);
  assert.equal(totals.subtotalMinor, 4800n);
  assert.equal(totals.discountMinor, 380n, "10% of 3800 (floor per line)");
  assert.equal(totals.totalMinor, 4800n - 380n, "client cannot move the final amount — only the server's math can");
});
