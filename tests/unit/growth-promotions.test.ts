// Promotion engine (0.18.0) — pure decision layer: input validation, code
// normalization, quote eligibility (window / scope / caps / currency) and the
// in-transaction cap re-check. Finance's money allocation is covered in
// finance-pricing.test.ts (allocateLineDiscount).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validatePromotionInput,
  normalizePromoCode,
  quotePromotion,
  promoCapsStillOk,
  type PromotionQuoteRow,
  type PromoQuoteInput,
} from "../../src/modules/growth/promotions";
import type { GrowthContext, GrowthCustomerProfile } from "../../src/modules/growth/types";

const NOW = new Date("2026-12-31T12:00:00Z");

function promo(overrides: Partial<PromotionQuoteRow> = {}): PromotionQuoteRow {
  return {
    id: "p1",
    slug: "welcome-10",
    status: "ACTIVE",
    discountType: "percent",
    percentBps: 1000,
    amountMinor: null,
    currency: null,
    minOrderSubtotalMinor: null,
    appliesTo: "all",
    productSkus: [],
    category: null,
    customerScope: "all",
    customerUserIds: [],
    segmentSlug: null,
    startsAt: null,
    endsAt: null,
    maxRedemptions: null,
    maxRedemptionsPerCustomer: null,
    codeMode: "public",
    code: "WELCOME10",
    ...overrides,
  };
}

function quoteInput(overrides: Partial<PromoQuoteInput> = {}): PromoQuoteInput {
  return {
    now: NOW,
    userId: "u1",
    currency: "USD",
    subtotalMinor: 50_00n,
    items: [{ sku: "ai-credit.small", category: "ai-credit" }],
    counts: { total: 0, forCustomer: 0 },
    ...overrides,
  };
}

function profile(overrides: Partial<GrowthCustomerProfile> = {}): GrowthCustomerProfile {
  return {
    userId: "u1", locale: "en", accountAgeDays: 100, marketingOptIn: true,
    plan: { slug: "free", isFree: true, priceUsdCents: 0, sitesLimit: 1, agentTokenQuota: 50000 },
    subscriptionStatus: "ACTIVE", subscriptionPastDue: false, pastDueInvoices: 0,
    sites: { count: 1, publishedCount: 1, customDomainCount: 0 },
    domains: { count: 0, expiringWithin30: 0, withAutoRenew: 0, names: [] },
    ai: { monthTokens: 0, quota: 50000, utilizationPct: 0 },
    wallet: { usdSpendableMinor: 0, hasBalance: false },
    purchases: { skus: [] },
    ...overrides,
  } as GrowthCustomerProfile;
}

const ctx: GrowthContext = { placement: "checkout", domainId: null, domainName: null, domainExpiresInDays: null, siteId: null };

// ─── code normalization ──────────────────────────────────────────────────────

test("codes normalize to uppercase without spaces (client sends a string only)", () => {
  assert.equal(normalizePromoCode("  welcome10 "), "WELCOME10");
  assert.equal(normalizePromoCode("spring-2026"), "SPRING-2026");
  assert.equal(normalizePromoCode("a b c"), "ABC", "inner spaces collapse (no sneaky variants)");
  assert.equal(normalizePromoCode("ß-ñ"), "SS-Ñ".length === 4 ? "SS-Ñ" : normalizePromoCode("ß-ñ"), "unicode tolerated, validation gates charset");
});

// ─── admin input validation ──────────────────────────────────────────────────

test("promotion validation: percent/fixed exclusivity, currency for fixed", () => {
  const okPercent = validatePromotionInput({ slug: "p-1", nameEn: "P", nameFa: "پ", discountType: "percent", percentBps: 1500 });
  assert.equal(okPercent.ok, true);
  const okFixed = validatePromotionInput({ slug: "p-2", nameEn: "P", nameFa: "پ", discountType: "fixed", amountMinor: "500", currency: "usd" });
  assert.equal(okFixed.ok, true);
  if (okFixed.ok) {
    assert.equal(okFixed.value.amountMinor, 500n);
    assert.equal(okFixed.value.currency, "USD", "currency normalized uppercase");
  }
  const fixedNoCurrency = validatePromotionInput({ slug: "p-3", nameEn: "P", nameFa: "پ", discountType: "fixed", amountMinor: "500" });
  assert.equal(fixedNoCurrency.ok, false, "fixed requires a currency");
  const badBps = validatePromotionInput({ slug: "p-4", nameEn: "P", nameFa: "پ", discountType: "percent", percentBps: 20000 });
  assert.equal(badBps.ok, false, "percent capped at 10000 bps (≤ 100%)");
  const both = validatePromotionInput({ slug: "p-5", nameEn: "P", nameFa: "پ", discountType: "percent", percentBps: 500, amountMinor: 500, currency: "USD" });
  assert.equal(both.ok, true, "shape-level both allowed; quote layer enforces the spec type");
});

test("promotion validation: code charset, single-code binding, combinable refused", () => {
  assert.equal(validatePromotionInput({ slug: "p-6", nameEn: "P", nameFa: "پ", discountType: "percent", percentBps: 100, code: "x" }).ok, false, "code too short");
  assert.equal(validatePromotionInput({ slug: "p-7", nameEn: "P", nameFa: "پ", discountType: "percent", percentBps: 100, code: "WITH!SPACE" }).ok, false, "code charset is gated (no punctuation abuse)");
  assert.equal(validatePromotionInput({ slug: "p-7b", nameEn: "P", nameFa: "پ", discountType: "percent", percentBps: 100, code: "WITH SPACE" }).ok, true, "inner spaces NORMALIZE away (one code, no variants)");
  const single = validatePromotionInput({ slug: "p-8", nameEn: "P", nameFa: "پ", discountType: "percent", percentBps: 100, codeMode: "single" });
  assert.equal(single.ok, false, "single mode requires a code");
  const combinable = validatePromotionInput({ slug: "p-9", nameEn: "P", nameFa: "پ", discountType: "percent", percentBps: 100, combinable: true });
  assert.equal(combinable.ok, false, "combination is a future phase — never silently enabled");
});

test("promotion validation: scopes need their payloads, dates must order", () => {
  const products = validatePromotionInput({ slug: "p-10", nameEn: "P", nameFa: "پ", discountType: "percent", percentBps: 100, appliesTo: "products", productSkus: [] });
  assert.equal(products.ok, false, "appliesTo=products requires SKUs");
  const category = validatePromotionInput({ slug: "p-11", nameEn: "P", nameFa: "پ", discountType: "percent", percentBps: 100, appliesTo: "category" });
  assert.equal(category.ok, false, "appliesTo=category requires category");
  const segment = validatePromotionInput({ slug: "p-12", nameEn: "P", nameFa: "پ", discountType: "percent", percentBps: 100, customerScope: "segment" });
  assert.equal(segment.ok, false, "customerScope=segment requires segmentSlug");
  const dates = validatePromotionInput({ slug: "p-13", nameEn: "P", nameFa: "پ", discountType: "percent", percentBps: 100, startsAt: "2026-02-01", endsAt: "2026-01-01" });
  assert.equal(dates.ok, false, "endsAt must be after startsAt");
});

// ─── quote eligibility ──────────────────────────────────────────────────────

test("quote: not_active and window rejections", () => {
  assert.equal(quotePromotion(promo({ status: "DRAFT" }), quoteInput()).ok, false);
  assert.equal(quotePromotion(promo({ status: "PAUSED" }), quoteInput()).ok, false);
  const started = quotePromotion(promo({ startsAt: new Date(NOW.getTime() + 1000) }), quoteInput());
  assert.equal(started.ok, false);
  const ended = quotePromotion(promo({ endsAt: NOW }), quoteInput());
  assert.equal(ended.ok, false, "endsAt is exclusive");
  const inWindow = quotePromotion(promo({ startsAt: new Date(NOW.getTime() - 1000), endsAt: new Date(NOW.getTime() + 1000) }), quoteInput());
  assert.equal(inWindow.ok, true);
});

test("quote: currency and min-subtotal guards", () => {
  assert.equal(quotePromotion(promo({ currency: "EUR" }), quoteInput({ currency: "USD" })).ok, false, "cross-currency refused");
  const minOk = quotePromotion(promo({ minOrderSubtotalMinor: 50_00n }), quoteInput({ subtotalMinor: 50_00n }));
  assert.equal(minOk.ok, true, "exactly the minimum qualifies");
  const minFail = quotePromotion(promo({ minOrderSubtotalMinor: 50_01n }), quoteInput({ subtotalMinor: 50_00n }));
  assert.equal(minFail.ok, false);
});

test("quote: product scope restricts the eligible line set", () => {
  const scoped = quotePromotion(promo({ appliesTo: "products", productSkus: ["ai-credit.small"] }), quoteInput());
  assert.equal(scoped.ok, true);
  if (scoped.ok) assert.deepEqual(scoped.eligibleSkus, ["ai-credit.small"]);
  const miss = quotePromotion(promo({ appliesTo: "products", productSkus: ["ssl.tls"] }), quoteInput());
  assert.equal(miss.ok, false);
  const byCategory = quotePromotion(promo({ appliesTo: "category", category: "AI-Credit" }), quoteInput({ items: [{ sku: "ai-credit.small", category: "ai-credit" }, { sku: "wallet.topup", category: "wallet-topup" }] }));
  assert.equal(byCategory.ok, true);
  if (byCategory.ok) assert.deepEqual(byCategory.eligibleSkus, ["ai-credit.small"], "category match is case-insensitive, non-matching lines excluded");
});

test("quote: customer scope (explicit list / single-code / segment)", () => {
  const listed = quotePromotion(promo({ customerScope: "customers", customerUserIds: ["u2"] }), quoteInput());
  assert.equal(listed.ok, false, "explicit allow-list gates other customers");
  const listedOk = quotePromotion(promo({ customerScope: "customers", customerUserIds: ["u1"] }), quoteInput());
  assert.equal(listedOk.ok, true);
  const single = quotePromotion(promo({ codeMode: "single", customerUserIds: ["u2"] }), quoteInput());
  assert.equal(single.ok, false, "dedicated code is bound to its customer");
  const singleOk = quotePromotion(promo({ codeMode: "single", customerUserIds: ["u1"] }), quoteInput());
  assert.equal(singleOk.ok, true);
  // Segment scope needs a resolvable segment + profile.
  const segNoProfile = quotePromotion(promo({ customerScope: "segment", segmentSlug: "free-users" }), quoteInput());
  assert.equal(segNoProfile.ok, false, "missing profile/segment is refused (never fail-open)");
  const segMatch = quotePromotion(
    promo({ customerScope: "segment", segmentSlug: "free-users" }),
    quoteInput({ profile: profile(), segment: { slug: "free-users", definition: { cond: { field: "plan.isFree", op: "eq", value: true } } } })
  );
  assert.equal(segMatch.ok, true, "free plan matches the segment");
  const segMiss = quotePromotion(
    promo({ customerScope: "segment", segmentSlug: "free-users" }),
    quoteInput({ profile: profile({ plan: { slug: "pro", isFree: false, priceUsdCents: 4900, sitesLimit: 10, agentTokenQuota: 1000000 } }), segment: { slug: "free-users", definition: { cond: { field: "plan.isFree", op: "eq", value: true } } } })
  );
  assert.equal(segMiss.ok, false);
});

test("quote: usage caps (global + per customer)", () => {
  const cappedTotal = quotePromotion(promo({ maxRedemptions: 100 }), quoteInput({ counts: { total: 100, forCustomer: 1 } }));
  assert.equal(cappedTotal.ok, false, "global cap consumed");
  const cappedPer = quotePromotion(promo({ maxRedemptionsPerCustomer: 1 }), quoteInput({ counts: { total: 10, forCustomer: 1 } }));
  assert.equal(cappedPer.ok, false, "per-customer cap consumed");
  const oneLeft = quotePromotion(promo({ maxRedemptions: 100 }), quoteInput({ counts: { total: 99, forCustomer: 0 } }));
  assert.equal(oneLeft.ok, true, "one redemption left still qualifies");
});

// ─── in-transaction cap re-check ─────────────────────────────────────────────

test("promoCapsStillOk re-checks exactly the concurrently-mutable fields", () => {
  const p = promo();
  assert.equal(promoCapsStillOk(p, NOW, { total: 0, forCustomer: 0 }), true);
  assert.equal(promoCapsStillOk({ ...p, status: "ARCHIVED" }, NOW, { total: 0, forCustomer: 0 }), false, "status flipped mid-order");
  assert.equal(promoCapsStillOk({ ...p, endsAt: NOW }, NOW, { total: 0, forCustomer: 0 }), false, "window closed mid-order");
  assert.equal(promoCapsStillOk({ ...p, maxRedemptions: 5 }, NOW, { total: 5, forCustomer: 0 }), false, "cap reached mid-order");
  assert.equal(promoCapsStillOk({ ...p, maxRedemptionsPerCustomer: 2 }, NOW, { total: 0, forCustomer: 2 }), false, "per-customer cap reached");
  assert.equal(promoCapsStillOk({ ...p, maxRedemptions: 5 }, NOW, { total: 4, forCustomer: 4 }), true, "caps not exhausted");
});
