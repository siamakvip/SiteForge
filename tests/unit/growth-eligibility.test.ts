// Eligibility pipeline (spec §4/§7) + frequency caps — the deterministic gate
// order, deny-wins conflict rule, ownership suppression and cap enforcement.
import { test } from "node:test";
import assert from "node:assert/strict";
import { selectOffers } from "../../src/modules/growth/eligibility";
import { DEFAULT_MARKETING_FREQUENCY, checkCaps, resolveFrequency, dismissedUntilFor } from "../../src/modules/growth/frequency";
import type { GrowthContext, GrowthCustomerProfile, OfferCandidate, OfferCounters, RuleNode } from "../../src/modules/growth/types";

function profile(overrides: Partial<GrowthCustomerProfile> = {}): GrowthCustomerProfile {
  return {
    userId: "u1", locale: "en", accountAgeDays: 100, marketingOptIn: true,
    plan: { slug: "free", isFree: true, priceUsdCents: 0, sitesLimit: 1, agentTokenQuota: 50000 },
    subscriptionStatus: "ACTIVE", subscriptionPastDue: false, pastDueInvoices: 0,
    sites: { count: 2, publishedCount: 1, customDomainCount: 0 },
    domains: { count: 0, expiringWithin30: 0, withAutoRenew: 0, names: [] },
    ai: { monthTokens: 45000, quota: 50000, utilizationPct: 90 },
    wallet: { usdSpendableMinor: 0, hasBalance: false },
    purchases: { skus: [] },
    ...overrides,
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

const emptyCounters: OfferCounters = {
  lifetimeImpressions: 0, impressions24h: 0, impressions7d: 0,
  lastImpressionAt: null, dismissedUntil: null, dismissedBefore: false,
};

function run(offers: OfferCandidate[], opts: Partial<Parameters<typeof selectOffers>[0]> = {}) {
  return selectOffers({
    placement: "dashboard",
    offers,
    profile: profile(),
    context: ctx,
    segments: [],
    counters: new Map(),
    servedTodayOfferIds: new Set(),
    now: new Date("2026-12-31T12:00:00Z"),
    limit: 3,
    ...opts,
  });
}

test("no audience configured → offer serves to everyone", () => {
  const out = run([offer()]);
  assert.equal(out.served.length, 1);
  assert.equal(out.dropped.length, 0);
});

test("audience segments gate the offer (no DB needed — inline segment defs)", () => {
  const o = offer({ audience: { segments: ["free-users"] } });
  const out = run([o], {
    segments: [{ slug: "free-users", definition: { cond: { field: "plan.isFree", op: "eq", value: true } } }],
  });
  assert.equal(out.served.length, 1);
  assert.deepEqual(out.served[0].matchedSegments, ["free-users"]);

  const out2 = run([o], {
    profile: profile({ plan: { slug: "pro", isFree: false, priceUsdCents: 4900, sitesLimit: 10, agentTokenQuota: 1000000 } }),
    segments: [{ slug: "free-users", definition: { cond: { field: "plan.isFree", op: "eq", value: true } } }],
  });
  assert.equal(out2.served.length, 0);
  assert.equal(out2.dropped[0]?.reason, "audience");
});

test("audience rules gate the offer (free plan + 2 sites → upgrade offer)", () => {
  const o = offer({
    audience: { rules: { all: [
      { cond: { field: "plan.isFree", op: "eq", value: true } },
      { cond: { field: "sites.count", op: "gte", value: 2 } },
    ] } },
  });
  assert.equal(run([o]).served.length, 1);
  assert.equal(run([o], { profile: profile({ sites: { count: 1, publishedCount: 0, customDomainCount: 0 } }) }).served.length, 0);
});

test("deny (exclusion) always wins over an audience match", () => {
  const o = offer({
    audience: { rules: { cond: { field: "plan.isFree", op: "eq", value: true } } },
    exclusion: { cond: { field: "ai.utilizationPct", op: "gte", value: 80 } },
  });
  const out = run([o]); // profile has 90% utilization
  assert.equal(out.served.length, 0);
  assert.equal(out.dropped[0]?.reason, "excluded");
});

test("marketing consent suppresses non-essential offers; essential bypasses", () => {
  const marketing = offer();
  const essential = offer({ essential: true });
  const noConsent = profile({ marketingOptIn: false });
  const out = run([marketing, essential], { profile: noConsent });
  assert.equal(out.served.length, 1);
  assert.equal(out.served[0].offer.essential, true);
  assert.equal(out.dropped.find((d) => d.offer.slug === marketing.slug)?.reason, "consent");
});

test("ownership suppression: purchased SKU and current plan", () => {
  const skuOffer = offer({ productKind: "catalog", productSku: "ai-credit.small" });
  const out = run([skuOffer], { profile: profile({ purchases: { skus: ["ai-credit.small"] } }) });
  assert.equal(out.dropped[0]?.reason, "owned");

  const repurchasable = offer({ productKind: "catalog", productSku: "ai-credit.small", repurchasable: true });
  assert.equal(run([repurchasable], { profile: profile({ purchases: { skus: ["ai-credit.small"] } }) }).served.length, 1);

  const planOffer = offer({ productKind: "plan", productRef: "free" });
  const out3 = run([planOffer]);
  assert.equal(out3.dropped[0]?.reason, "owned", "already ON the offered plan");
});

test("paused campaign silences its offers; live campaign does not", () => {
  const paused = offer({ campaignId: "c1", campaignActive: false });
  const live = offer({ campaignId: "c2", campaignActive: true });
  const out = run([paused, live]);
  assert.equal(out.served.length, 1);
  assert.equal(out.dropped[0]?.reason, "campaign_paused");
});

test("unavailable product (inactive catalog row) is dropped", () => {
  const o = offer({ productKind: "catalog", productSku: "gone.sku", productAvailable: false });
  const out = run([o]);
  assert.equal(out.dropped[0]?.reason, "product_unavailable");
});

test("frequency caps: lifetime max, per day, cooldown, dismissal window", () => {
  const now = new Date("2026-12-31T12:00:00Z");

  const counters: OfferCounters = { ...emptyCounters, lifetimeImpressions: 5 };
  const o = offer({ maxImpressions: 5 });
  assert.equal(checkCaps({ offer: o, caps: resolveFrequency(o), counters, now }).reason, "cap_lifetime");

  const o2 = offer();
  assert.equal(
    checkCaps({ offer: o2, caps: resolveFrequency(o2), counters: { ...emptyCounters, impressions24h: DEFAULT_MARKETING_FREQUENCY.perDay }, now }).reason,
    "cap_day"
  );
  assert.equal(
    checkCaps({ offer: o2, caps: resolveFrequency(o2), counters: { ...emptyCounters, impressions7d: DEFAULT_MARKETING_FREQUENCY.perWeek }, now }).reason,
    "cap_week"
  );
  assert.equal(
    checkCaps({
      offer: o2, caps: resolveFrequency(o2),
      counters: { ...emptyCounters, lastImpressionAt: new Date(now.getTime() - 60 * 60_000) }, // 1h ago < 6h cooldown
      now,
    }).reason,
    "cap_cooldown"
  );
  assert.equal(
    checkCaps({
      offer: o2, caps: resolveFrequency(o2),
      counters: { ...emptyCounters, lastImpressionAt: new Date(now.getTime() - 10 * 3_600_000) }, // 10h ago > 6h
      now,
    }).ok,
    true
  );
  assert.equal(
    checkCaps({ offer: o2, caps: resolveFrequency(o2), counters: { ...emptyCounters, dismissedUntil: new Date(now.getTime() + 86_400_000) }, now }).reason,
    "dismissed"
  );
});

test("pipeline enforces caps via counters (per-day + dismissal)", () => {
  const o = offer();
  const counters = new Map([
    [o.id, { ...emptyCounters, impressions24h: DEFAULT_MARKETING_FREQUENCY.perDay }],
  ]);
  const out = run([o], { counters });
  assert.equal(out.served.length, 0);
  assert.equal(out.dropped[0]?.reason, "cap_day");

  const counters2 = new Map([
    [o.id, { ...emptyCounters, dismissedUntil: new Date("2026-12-31T13:00:00Z") }],
  ]);
  assert.equal(run([o], { counters: counters2 }).dropped[0]?.reason, "dismissed");
});

test("global daily cap counts DISTINCT marketing offers; essential exempt; already-served exempt", () => {
  const o1 = offer();
  // Fill the day's quota with 12 distinct marketing offers, o1 among them.
  const servedToday = new Set<string>([o1.id]);
  for (let i = 0; i < 11; i++) servedToday.add(`other-${i}`);
  // o1 was already served today → still allowed to be re-served
  assert.equal(run([o1], { servedTodayOfferIds: servedToday }).served.length, 1);
  const o2 = offer();
  assert.equal(run([o2], { servedTodayOfferIds: servedToday }).dropped[0]?.reason, "global_cap");
  const essential = offer({ essential: true });
  assert.equal(run([essential], { servedTodayOfferIds: servedToday }).served.length, 1);
});

test("limit slices ranked output; the rest drop as ranked_out", () => {
  const offers = [offer({ priority: 10 }), offer({ priority: 5 }), offer({ priority: 1 })];
  const out = run(offers, { limit: 2 });
  assert.equal(out.served.length, 2);
  assert.equal(out.dropped.length, 1);
  assert.equal(out.dropped[0]?.reason, "ranked_out");
  // highest priority first
  assert.deepEqual(out.served.map((s) => s.offer.priority), [10, 5]);
});

test("essential ranks above high-priority marketing offers", () => {
  const essential = offer({ essential: true, priority: 0, slug: "a-essential" });
  const marketing = offer({ priority: 3, slug: "z-marketing" });
  const out = run([marketing, essential]);
  assert.equal(out.served[0].offer.essential, true);
});

test("context-matched offers get a ranking boost", () => {
  const ctxDomain: GrowthContext = { ...ctx, domainExpiresInDays: 5 };
  const renewal = offer({
    essential: true,
    audience: { rules: { cond: { field: "context.domainExpiresInDays", op: "lte", value: 30 } } },
  });
  const generic = offer({ priority: 0 });
  const out = run([generic, renewal], { context: ctxDomain });
  assert.equal(out.served[0].offer.slug, renewal.slug);
});

test("campaign-level frequency override wins over the offer config", () => {
  const o = offer({
    campaignId: "c1",
    campaignActive: true,
    frequency: { perDay: 3 },
    campaignFrequency: { perDay: 1 },
  });
  assert.equal(resolveFrequency(o).perDay, 1);
});

test("dismissal suppression window helper", () => {
  const now = new Date("2026-12-31T12:00:00Z");
  const until = dismissedUntilFor(DEFAULT_MARKETING_FREQUENCY, now);
  assert.equal(until.getTime(), now.getTime() + DEFAULT_MARKETING_FREQUENCY.dismissDays * 86_400_000);
});

// ─── past-due financial guard (audit §1) ────────────────────────────────────

test("past-due customer is never pitched new sales (past_due drop)", () => {
  const o = offer({ audience: { segments: ["free-users"] } });
  const out = run([o], { profile: profile({ pastDueInvoices: 1 }) });
  assert.equal(out.served.length, 0);
  assert.equal(out.dropped[0]?.reason, "past_due");
});

test("past-due via subscription status also suppresses marketing offers", () => {
  const o = offer({ audience: { rules: { cond: { field: "sites.count", op: "gte", value: 1 } } } });
  const out = run([o], {
    profile: profile({ subscriptionPastDue: true, subscriptionStatus: "PAST_DUE" }),
  });
  assert.equal(out.served.length, 0);
  assert.equal(out.dropped[0]?.reason, "past_due");
});

test("essential product notices still serve for past-due customers", () => {
  const o = offer({ essential: true });
  const out = run([o], { profile: profile({ pastDueInvoices: 2 }) });
  assert.equal(out.served.length, 1);
});

test("debt-recovery offer explicitly targeting the past-due segment passes", () => {
  const recovery = offer({ audience: { segments: ["past-due-customers"] } });
  const marketing = offer({ slug: "z-plain", audience: { segments: ["free-users"] } });
  const segments: { slug: string; definition: RuleNode }[] = [
    { slug: "past-due-customers", definition: { any: [{ cond: { field: "pastDueInvoices", op: "gt", value: 0 } }] } },
  ];
  const out = run([marketing, recovery], {
    profile: profile({ pastDueInvoices: 1 }),
    segments,
  });
  assert.equal(out.served.length, 1);
  assert.equal(out.served[0].offer.slug, recovery.slug);
  assert.equal(out.dropped[0]?.reason, "past_due");
});

test("non-past-due customers are unaffected by the guard", () => {
  const o = offer({ audience: { segments: ["free-users"] } });
  const segments: { slug: string; definition: RuleNode }[] = [
    { slug: "free-users", definition: { all: [{ cond: { field: "plan.isFree", op: "eq", value: true } }] } },
  ];
  const out = run([o], { profile: profile({ pastDueInvoices: 0, subscriptionPastDue: false }), segments });
  assert.equal(out.served.length, 1);
});
