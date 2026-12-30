// Pricing engine (spec §3/§4) + refund bounds + proration primitives.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  computeLine,
  computeTotals,
  refundableMinor,
  prorateUnusedMinor,
  composeSplit,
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
