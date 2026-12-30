// Serve-time defensive rule validation (0.18.0) — FAIL-CLOSED guarantees:
// a structurally invalid rule tree drops ONLY its own candidate
// (`rule_error`), never the whole placement; invalid segment definitions
// exclude just that segment. Covers corrupt JSON shapes, unknown operators
// and invalid structures as they would arrive from old seeds or manual DB
// edits (write-time validation never saw them).
import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeServeInput } from "../../src/modules/growth/service";
import { selectOffers } from "../../src/modules/growth/eligibility";
import type { EligibilitySegment } from "../../src/modules/growth/eligibility";
import type { GrowthContext, GrowthCustomerProfile, OfferCandidate } from "../../src/modules/growth/types";

function profile(): GrowthCustomerProfile {
  return {
    userId: "u1", locale: "en", accountAgeDays: 100, marketingOptIn: true,
    plan: { slug: "free", isFree: true, priceUsdCents: 0, sitesLimit: 1, agentTokenQuota: 50000 },
    subscriptionStatus: "ACTIVE", subscriptionPastDue: false, pastDueInvoices: 0,
    sites: { count: 1, publishedCount: 1, customDomainCount: 0 },
    domains: { count: 0, expiringWithin30: 0, withAutoRenew: 0, names: [] },
    ai: { monthTokens: 0, quota: 50000, utilizationPct: 0 },
    wallet: { usdSpendableMinor: 0, hasBalance: false },
    purchases: { skus: [] },
  } as GrowthCustomerProfile;
}

const ctx: GrowthContext = { placement: "dashboard", domainId: null, domainName: null, domainExpiresInDays: null, siteId: null };

let seq = 0;
function offer(overrides: Partial<OfferCandidate> = {}): OfferCandidate {
  seq += 1;
  return {
    id: `o${seq}`,
    slug: `offer-${seq}`,
    type: "UPSELL",
    campaignId: null,
    campaignActive: null,
    titleEn: "t", titleFa: "t",
    descEn: null, descFa: null,
    icon: null, ctaEn: null, ctaFa: null, ctaHref: "/dashboard",
    productKind: "none", productSku: null, productRef: null,
    repurchasable: false, productAvailable: true,
    essential: false, priority: 0, startAt: null, maxImpressions: null,
    audience: null, exclusion: null, frequency: null, campaignFrequency: null,
    ...overrides,
  };
}

// NOTE: the raw-DB shapes below are intentionally INVALID trees that the
// candidate mapper would pass through as-is (parseAudience tolerates
// object-shaped rules; exclusionJson is cast verbatim).

test("unknown operator in audience rules → that offer drops (fail-closed)", () => {
  const broken = offer({ audience: { rules: { cond: { field: "sites.count", op: "hax", value: 1 } } as never } });
  const healthy = offer();
  const sanitized = sanitizeServeInput([broken, healthy], []);
  assert.equal(sanitized.candidates.length, 1, "healthy offer survives");
  assert.equal(sanitized.candidates[0].id, healthy.id);
  assert.equal(sanitized.preDropped.length, 1);
  assert.equal(sanitized.preDropped[0].reason, "rule_error");
  assert.equal(sanitized.preDropped[0].offer.slug, broken.slug);
});

test("corrupt JSON shapes (arrays, wrong types, empty nodes) → rule_error", () => {
  const shapes: unknown[] = [
    ["not", "an", "object"],                    // array where object expected
    { all: "not-an-array" },                    // wrong container type
    { all: [] },                                // empty all → fail-open candidate, killed here
    {},                                         // empty node (matches everything → killed)
    { any: [{ cond: { field: "x", op: "eq" } }] }, // missing value
    { cond: { field: "x", op: "in", value: "no-array" } }, // in requires array
    { cond: { field: "x", op: "gte", value: "abc" } },     // non-numeric bound
    { all: [{ cond: { field: "x", op: "eq", value: 1 } }, { not: { cond: {} } }] }, // nested empty
  ];
  for (const shape of shapes) {
    const broken = offer({ audience: { rules: shape as never } });
    const sanitized = sanitizeServeInput([broken], []);
    assert.equal(sanitized.preDropped.length, 1, `shape ${JSON.stringify(shape)} must fail closed`);
    assert.equal(sanitized.preDropped[0].reason, "rule_error");
    assert.equal(sanitized.candidates.length, 0);
  }
});

test("broken EXCLUSION rules drop the candidate too (deny path validated)", () => {
  const broken = offer({ exclusion: { cond: { field: "x", op: "weird-op" } } as never });
  const sanitized = sanitizeServeInput([broken], []);
  assert.equal(sanitized.preDropped.length, 1);
  assert.equal(sanitized.candidates.length, 0);
});

test("invalid SEGMENT definitions are excluded, valid ones keep working", () => {
  const brokenSeg: EligibilitySegment = { slug: "broken", definition: { all: [] } as never };
  const goodSeg: EligibilitySegment = { slug: "good", definition: { cond: { field: "plan.isFree", op: "eq", value: true } } };
  const sanitized = sanitizeServeInput([], [brokenSeg, goodSeg]);
  assert.deepEqual(sanitized.segments.map((s) => s.slug), ["good"]);
});

test("placement keeps serving the healthy candidates alongside broken ones", () => {
  // One offer with a corrupt tree does NOT take down the placement: the
  // healthy offer still ranks and serves.
  const broken = offer({ slug: "broken-offer", audience: { rules: { all: [] } as never } });
  const healthy = offer({ slug: "healthy-offer", priority: 10 });
  const sanitized = sanitizeServeInput([broken, healthy], []);
  const outcome = selectOffers({
    placement: "dashboard",
    offers: sanitized.candidates,
    profile: profile(),
    context: ctx,
    segments: sanitized.segments,
    counters: new Map(),
    servedTodayOfferIds: new Set(),
    now: new Date("2026-12-31T12:00:00Z"),
    limit: 3,
  });
  assert.equal(outcome.served.length, 1);
  assert.equal(outcome.served[0].offer.slug, "healthy-offer");
  // The dropped candidate appears in the report with rule_error (admin preview
  // visibility) but writes NO funnel row (not an ELIGIBLE drop reason).
  assert.deepEqual(sanitized.preDropped.map((d) => d.offer.slug), ["broken-offer"]);
});

test("absent rules are valid (audience/exclusion null → not rule_error)", () => {
  const plain = offer();
  const sanitized = sanitizeServeInput([plain], []);
  assert.equal(sanitized.candidates.length, 1);
  assert.equal(sanitized.preDropped.length, 0);
});
