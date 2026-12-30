// Growth attribution policy (0.18.0) — the PURE decision layer: claim window
// resolution, product binding (finance items / domain action), event-id shape.
// DB orchestration idempotency is enforced by unique constraints and covered
// end-to-end by scripts/e2e-growth.mjs; these tests lock the policy itself.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_ATTRIBUTION_WINDOW_HOURS,
  MAX_ATTRIBUTION_WINDOW_HOURS,
  resolveAttributionWindowHours,
  eventWithinClaimWindow,
  offerMatchesFinanceItems,
  offerMatchesDomainAction,
  isPlausibleEventId,
} from "../../src/modules/growth/attribution";

test("claim window: default, clamps and invalid admin settings", () => {
  assert.equal(resolveAttributionWindowHours(null), DEFAULT_ATTRIBUTION_WINDOW_HOURS);
  assert.equal(resolveAttributionWindowHours(undefined), DEFAULT_ATTRIBUTION_WINDOW_HOURS);
  assert.equal(resolveAttributionWindowHours(Number.NaN), DEFAULT_ATTRIBUTION_WINDOW_HOURS);
  assert.equal(resolveAttributionWindowHours(-5), DEFAULT_ATTRIBUTION_WINDOW_HOURS, "negative falls back to default");
  assert.equal(resolveAttributionWindowHours(0), 0, "0 disables claiming (immediate expiry)");
  assert.equal(resolveAttributionWindowHours(168), 168, "1 week");
  assert.equal(resolveAttributionWindowHours(99_999), MAX_ATTRIBUTION_WINDOW_HOURS, "clamped to ≤ 1 year");
  assert.equal(resolveAttributionWindowHours(72.9), 72, "floored to whole hours");
});

test("claim window: boundary semantics (exactly at the edge still claims)", () => {
  const servedAt = new Date("2026-12-31T00:00:00Z");
  const now = new Date("2027-01-03T00:00:00Z"); // 72h later
  assert.equal(eventWithinClaimWindow(servedAt, now, 72), true, "exactly 72h is inside");
  assert.equal(
    eventWithinClaimWindow(servedAt, new Date(now.getTime() + 1), 72),
    false,
    "1ms past the window is expired"
  );
  assert.equal(eventWithinClaimWindow(servedAt, servedAt, 72), true, "fresh event");
});

test("finance orders: catalog offers bind to the order SKU list", () => {
  const catalogOffer = { productKind: "catalog", productSku: "ai-credit.small" };
  assert.equal(offerMatchesFinanceItems(catalogOffer, ["ai-credit.small"]), true);
  assert.equal(offerMatchesFinanceItems(catalogOffer, ["wallet.topup", "ai-credit.small"]), true, "multi-item order");
  assert.equal(offerMatchesFinanceItems(catalogOffer, ["wallet.topup"]), false, "unrelated order content");
  assert.equal(offerMatchesFinanceItems(catalogOffer, []), false, "empty order");
  const noSku = { productKind: "catalog", productSku: null };
  assert.equal(offerMatchesFinanceItems(noSku, ["ai-credit.small"]), false, "misconfigured offer never binds");
});

test("finance orders: plan/domain/none offers never claim finance orders", () => {
  // plan purchases flow through the legacy checkout (documented limitation);
  // domain offers bind to domain orders; unbound offers must not ride into
  // finance orders by guessing.
  assert.equal(offerMatchesFinanceItems({ productKind: "plan", productSku: null }, ["plan.pro"]), false);
  assert.equal(offerMatchesFinanceItems({ productKind: "domain", productSku: null }, []), false);
  assert.equal(offerMatchesFinanceItems({ productKind: "none", productSku: null }, ["wallet.topup"]), false);
});

test("domain orders: offers bind by action hint (REGISTER/RENEW)", () => {
  const registerOffer = { productKind: "domain", productRef: "REGISTER" };
  const renewOffer = { productKind: "domain", productRef: "RENEW" };
  const unrefOffer = { productKind: "domain", productRef: null };
  assert.equal(offerMatchesDomainAction(registerOffer, "REGISTER"), true);
  assert.equal(offerMatchesDomainAction(registerOffer, "register"), true, "case-insensitive action match");
  assert.equal(offerMatchesDomainAction(registerOffer, "RENEW"), false, "renewal cannot claim a first-domain offer");
  assert.equal(offerMatchesDomainAction(renewOffer, "RENEW"), true);
  assert.equal(offerMatchesDomainAction(renewOffer, "REGISTER"), false);
  assert.equal(offerMatchesDomainAction(unrefOffer, "RENEW"), true, "no ref = any domain action");
  assert.equal(offerMatchesDomainAction({ productKind: "catalog", productRef: "REGISTER" }, "REGISTER"), false, "non-domain offers never claim domain orders");
});

test("client eventId shape guard: no probing surface, no injection", () => {
  assert.equal(isPlausibleEventId("clx9d2k4m0000abcd1234efg"), true, "cuid-like");
  for (const bad of [
    "", "short", "a".repeat(65), "has space", "semi;colon", "../etc/passwd",
    "event-id-with-'quote", null, undefined, 123, {}, "%2e%2e%2f",
  ]) {
    assert.equal(isPlausibleEventId(bad), false, `rejects ${JSON.stringify(bad)}`);
  }
});
