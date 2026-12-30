// System segments (spec §3) must classify the synthetic profiles the spec
// describes — evaluated through the SAME rule engine as custom segments.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SYSTEM_SEGMENTS, matchesSegment } from "../../src/modules/growth/segments";
import type { GrowthCustomerProfile } from "../../src/modules/growth/types";

function profile(overrides: Partial<GrowthCustomerProfile> = {}): GrowthCustomerProfile {
  return {
    userId: "u1", locale: "en", accountAgeDays: 100, marketingOptIn: true,
    plan: { slug: "free", isFree: true, priceUsdCents: 0, sitesLimit: 1, agentTokenQuota: 50000 },
    subscriptionStatus: "ACTIVE", subscriptionPastDue: false, pastDueInvoices: 0,
    sites: { count: 1, publishedCount: 1, customDomainCount: 0 },
    domains: { count: 0, expiringWithin30: 0, withAutoRenew: 0, names: [] },
    ai: { monthTokens: 1000, quota: 50000, utilizationPct: 2 },
    wallet: { usdSpendableMinor: 0, hasBalance: false },
    purchases: { skus: [] },
    ...overrides,
  } as GrowthCustomerProfile;
}

const ctx = { placement: "dashboard" as const, domainId: null, domainName: null, domainExpiresInDays: null, siteId: null };

function def(slug: string) {
  const seg = SYSTEM_SEGMENTS.find((s) => s.slug === slug);
  assert.ok(seg, `system segment ${slug} must exist`);
  return seg!.definition;
}

test("free-users vs paid-users", () => {
  const free = profile();
  const paid = profile({
    plan: { slug: "pro", isFree: false, priceUsdCents: 4900, sitesLimit: 10, agentTokenQuota: 1000000 },
    subscriptionStatus: "ACTIVE",
  });
  assert.equal(matchesSegment(def("free-users"), free, ctx), true);
  assert.equal(matchesSegment(def("free-users"), paid, ctx), false);
  assert.equal(matchesSegment(def("paid-users"), paid, ctx), true);
  assert.equal(matchesSegment(def("paid-users"), free, ctx), false);
});

test("active-subscribers and past-due-customers (subscription OR overdue invoices)", () => {
  const active = profile({ subscriptionStatus: "ACTIVE" });
  const pastDue = profile({ subscriptionStatus: "PAST_DUE" });
  const invoiceDebt = profile({ subscriptionStatus: "ACTIVE", pastDueInvoices: 2 });
  assert.equal(matchesSegment(def("active-subscribers"), active, ctx), true);
  assert.equal(matchesSegment(def("past-due-customers"), pastDue, ctx), true);
  assert.equal(matchesSegment(def("past-due-customers"), invoiceDebt, ctx), true);
  assert.equal(matchesSegment(def("past-due-customers"), active, ctx), false);
});

test("high-usage vs low-usage", () => {
  const high = profile({ ai: { monthTokens: 90000, quota: 100000, utilizationPct: 90 } });
  const low = profile({ ai: { monthTokens: 500, quota: 100000, utilizationPct: 1 } });
  assert.equal(matchesSegment(def("high-usage"), high, ctx), true);
  assert.equal(matchesSegment(def("high-usage"), low, ctx), false);
  assert.equal(matchesSegment(def("low-usage"), low, ctx), true);
  assert.equal(matchesSegment(def("ai-frequent"), high, ctx), true);
});

test("without-custom-domain, domain-owners, expiring domains, multiple websites", () => {
  const noDomain = profile();
  const owner = profile({
    domains: { count: 2, expiringWithin30: 1, withAutoRenew: 1, names: ["a.com", "b.io"] },
    sites: { count: 4, publishedCount: 2, customDomainCount: 1 },
  });
  assert.equal(matchesSegment(def("without-custom-domain"), noDomain, ctx), true);
  assert.equal(matchesSegment(def("without-custom-domain"), owner, ctx), false);
  assert.equal(matchesSegment(def("domain-owners"), owner, ctx), true);
  assert.equal(matchesSegment(def("expiring-domains"), owner, ctx), true);
  assert.equal(matchesSegment(def("multiple-websites"), owner, ctx), true);
  assert.equal(matchesSegment(def("multiple-websites"), noDomain, ctx), false);
});

test("never-purchased-addons (empty finance-order SKU list)", () => {
  const buyer = profile({ purchases: { skus: ["ai-credit.small"] } });
  assert.equal(matchesSegment(def("never-purchased-addons"), profile(), ctx), true);
  assert.equal(matchesSegment(def("never-purchased-addons"), buyer, ctx), false);
});

test("trial-users ≈ young accounts without purchases", () => {
  const young = profile({ accountAgeDays: 3 });
  const youngBuyer = profile({ accountAgeDays: 3, purchases: { skus: ["wallet.topup"] } });
  const old = profile({ accountAgeDays: 400 });
  assert.equal(matchesSegment(def("trial-users"), young, ctx), true);
  assert.equal(matchesSegment(def("trial-users"), youngBuyer, ctx), false);
  assert.equal(matchesSegment(def("trial-users"), old, ctx), false);
});

test("every system segment has bilingual copy and a non-empty definition", () => {
  for (const seg of SYSTEM_SEGMENTS) {
    assert.ok(seg.slug.length > 0);
    assert.ok(seg.nameEn.length > 0);
    assert.ok(seg.nameFa.length > 0);
    assert.ok(seg.descriptionEn.length > 0);
    assert.ok(seg.descriptionFa.length > 0);
  }
  const slugs = SYSTEM_SEGMENTS.map((s) => s.slug);
  assert.equal(new Set(slugs).size, slugs.length, "segment slugs must be unique");
});
