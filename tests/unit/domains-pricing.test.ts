// Domain pricing math — pure (spec §5: purchase/sale/margin recorded
// separately; provider price changes never rewrite history — that is enforced
// by the order snapshot, tested here via pure math stability).

import { test } from "node:test";
import assert from "node:assert/strict";
import { computeSaleCents, grossMarginCents, quoteValidUntil } from "../../src/modules/domains/pricing";

test("markup: default percent, per-TLD override wins, clamped", () => {
  assert.equal(computeSaleCents(1000, 15), 1150);
  assert.equal(
    computeSaleCents(1000, 15, [{ tld: "io", markupOverridePct: 30 }], "io"),
    1300
  );
  assert.equal(computeSaleCents(1000, 200), 3000, "upper clamp 1000%");
  assert.equal(computeSaleCents(1000, -5), 1000, "lower clamp 0");
  assert.equal(computeSaleCents(1234, 15), 1419, "rounds to whole cents");
});

test("margin: sale − purchase", () => {
  assert.equal(grossMarginCents(1150, 1000), 150);
  assert.equal(grossMarginCents(900, 1000), -100);
});

test("quote validity window", () => {
  const t0 = new Date("2026-01-01T00:00:00Z");
  assert.equal(quoteValidUntil(t0, 3600).toISOString(), "2026-01-01T01:00:00.000Z");
  assert.equal(quoteValidUntil(t0, 0).toISOString(), t0.toISOString());
});
