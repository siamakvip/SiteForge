// Admin input validation (spec §9/§14) — offers, segments, campaigns and the
// campaign status machine. All server-side; the frontend can never inject
// targeting or discounts.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validateOfferInput,
  validateSegmentInput,
  validateCampaignInput,
  canTransitionCampaign,
} from "../../src/modules/growth/validation";

const baseOffer = {
  slug: "upgrade-plan-pro",
  type: "UPGRADE",
  titleEn: "Upgrade to Pro",
  titleFa: "ارتقا به Pro",
  placements: ["dashboard", "dashboard_recommended"],
};

test("valid offer payload passes with normalized values", () => {
  const r = validateOfferInput({ ...baseOffer, priority: 5, essential: true, audienceJson: { segments: ["free-users"] } });
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.deepEqual(r.value.placements, baseOffer.placements);
    assert.equal(r.value.essential, true);
    assert.deepEqual((r.value.audienceJson as { segments: string[] }).segments, ["free-users"]);
  }
});

test("invalid offers are rejected with per-field errors", () => {
  assert.equal(validateOfferInput({ ...baseOffer, slug: "BAD SLUG" }).ok, false);
  assert.equal(validateOfferInput({ ...baseOffer, type: "NOT_A_TYPE" }).ok, false);
  assert.equal(validateOfferInput({ ...baseOffer, placements: [] }).ok, false);
  assert.equal(validateOfferInput({ ...baseOffer, placements: ["not-a-placement"] }).ok, false, "unknown placement id");
  const missingTitles = validateOfferInput({ slug: "x-1", type: "UPSELL", placements: ["dashboard"] });
  assert.equal(missingTitles.ok, false);
  if (!missingTitles.ok) {
    assert.ok(missingTitles.errors.titleEn);
    assert.ok(missingTitles.errors.titleFa);
  }
  assert.equal(validateOfferInput({ ...baseOffer, priority: 5000 }).ok, false);
  assert.equal(validateOfferInput({ ...baseOffer, maxImpressions: 0 }).ok, false);
  assert.equal(validateOfferInput({ ...baseOffer, ctaHref: "javascript:alert(1)" }).ok, false, "non-internal href");
  assert.equal(validateOfferInput({ ...baseOffer, ctaHref: "/dashboard/billing" }).ok, true);
  assert.equal(
    validateOfferInput({ ...baseOffer, startAt: "2026-01-02", endAt: "2026-01-01" }).ok,
    false,
    "endAt must be after startAt"
  );
});

test("audience/exclusion rule JSON is validated structurally", () => {
  assert.equal(validateOfferInput({ ...baseOffer, audienceJson: { rules: "not-an-object" } }).ok, false);
  assert.equal(validateOfferInput({ ...baseOffer, exclusionJson: { cond: { field: "x", op: "hax" } } }).ok, false);
  assert.equal(
    validateOfferInput({ ...baseOffer, audienceJson: { rules: { all: [ { cond: { field: "sites.count", op: "gte", value: 2 } } ] } } }).ok,
    true
  );
  assert.equal(validateOfferInput({ ...baseOffer, audienceJson: null }).ok, true);
});

test("discount JSON is shape-checked but never applied (phase 2)", () => {
  assert.equal(validateOfferInput({ ...baseOffer, discountJson: { kind: "percent", value: 10 } }).ok, true);
  assert.equal(validateOfferInput({ ...baseOffer, discountJson: { kind: "percent", value: 150 } }).ok, false);
  assert.equal(validateOfferInput({ ...baseOffer, discountJson: { kind: "free_money", value: 10 } }).ok, false);
  assert.equal(validateOfferInput({ ...baseOffer, discountJson: null }).ok, true);
});

test("partial (PATCH) validation skips untouched required fields", () => {
  const r = validateOfferInput({ status: "ACTIVE" }, { partial: true });
  assert.equal(r.ok, true);
  const bad = validateOfferInput({ status: "WHAT" }, { partial: true });
  assert.equal(bad.ok, false);
});

test("segment validation", () => {
  const okSeg = validateSegmentInput({
    slug: "power-users", nameEn: "Power users", nameFa: "کاربران حرفه‌ای",
    definitionJson: { cond: { field: "ai.utilizationPct", op: "gte", value: 90 } },
  });
  assert.equal(okSeg.ok, true);
  const bad = validateSegmentInput({ slug: "x", nameEn: "n", nameFa: "n", definitionJson: { bogus: true } });
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.ok(bad.errors.definitionJson);
});

test("campaign validation + status machine", () => {
  assert.equal(validateCampaignInput({ slug: "spring", name: "Spring" }).ok, true);
  assert.equal(validateCampaignInput({ slug: "spring", name: "" }).ok, false);

  // allowed transitions
  assert.equal(canTransitionCampaign("DRAFT", "SCHEDULED"), true);
  assert.equal(canTransitionCampaign("DRAFT", "ACTIVE"), true);
  assert.equal(canTransitionCampaign("SCHEDULED", "ACTIVE"), true);
  assert.equal(canTransitionCampaign("ACTIVE", "PAUSED"), true);
  assert.equal(canTransitionCampaign("PAUSED", "ACTIVE"), true);
  assert.equal(canTransitionCampaign("ACTIVE", "COMPLETED"), true);
  assert.equal(canTransitionCampaign("COMPLETED", "ARCHIVED"), true);
  assert.equal(canTransitionCampaign("DRAFT", "ARCHIVED"), true);

  // forbidden transitions
  assert.equal(canTransitionCampaign("ARCHIVED", "ACTIVE"), false);
  assert.equal(canTransitionCampaign("COMPLETED", "ACTIVE"), false);
  assert.equal(canTransitionCampaign("PAUSED", "DRAFT"), false);
  assert.equal(canTransitionCampaign("ACTIVE", "DRAFT"), false);
});

test("campaign frequency JSON is coerced/validated", () => {
  assert.equal(validateCampaignInput({ slug: "spring", name: "n", frequencyJson: { perDay: 2 } }).ok, true);
  assert.equal(validateCampaignInput({ slug: "spring", name: "n", frequencyJson: { perDay: -1 } }).ok, false);
  // cooldownHours = 0 is meaningful: it DISABLES the cooldown
  assert.equal(validateCampaignInput({ slug: "spring", name: "n", frequencyJson: { cooldownHours: 0 } }).ok, true);
});
