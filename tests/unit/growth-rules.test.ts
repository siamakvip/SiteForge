// Rule engine (spec §4) — AND/OR/NOT composition, operators, validation.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  evaluateRules,
  validateRules,
  getRuleField,
} from "../../src/modules/growth/rules";
import type { GrowthContext, GrowthCustomerProfile } from "../../src/modules/growth/types";

function profile(overrides: Partial<GrowthCustomerProfile> = {}): GrowthCustomerProfile {
  return {
    userId: "u1",
    locale: "en",
    accountAgeDays: 100,
    marketingOptIn: true,
    plan: { slug: "free", isFree: true, priceUsdCents: 0, sitesLimit: 1, agentTokenQuota: 50000 },
    subscriptionStatus: "ACTIVE",
    subscriptionPastDue: false,
    pastDueInvoices: 0,
    sites: { count: 2, publishedCount: 1, customDomainCount: 0 },
    domains: { count: 0, expiringWithin30: 0, withAutoRenew: 0, names: [] },
    ai: { monthTokens: 42000, quota: 50000, utilizationPct: 84 },
    wallet: { usdSpendableMinor: 0, hasBalance: false },
    purchases: { skus: [] },
    ...overrides,
  } as GrowthCustomerProfile;
}

const context = (overrides: Partial<GrowthContext> = {}): GrowthContext => ({
  placement: "dashboard",
  domainId: null,
  domainName: null,
  domainExpiresInDays: null,
  siteId: null,
  ...overrides,
});

test("cond operators: eq/ne on nested profile fields", () => {
  const p = profile();
  const ctx = context();
  assert.equal(evaluateRules({ cond: { field: "plan.isFree", op: "eq", value: true } }, p, ctx).ok, true);
  assert.equal(evaluateRules({ cond: { field: "plan.isFree", op: "ne", value: true } }, p, ctx).ok, false);
  assert.equal(evaluateRules({ cond: { field: "sites.customDomainCount", op: "eq", value: 0 } }, p, ctx).ok, true);
});

test("cond operators: numeric comparisons with coercion", () => {
  const p = profile();
  const ctx = context();
  assert.equal(evaluateRules({ cond: { field: "ai.utilizationPct", op: "gte", value: 80 } }, p, ctx).ok, true);
  assert.equal(evaluateRules({ cond: { field: "ai.utilizationPct", op: "lt", value: 80 } }, p, ctx).ok, false);
  // string value still compares numerically
  assert.equal(evaluateRules({ cond: { field: "ai.utilizationPct", op: "gte", value: "80" } }, p, ctx).ok, true);
  // non-numeric comparison target never matches
  assert.equal(evaluateRules({ cond: { field: "plan.slug", op: "gte", value: 5 } }, p, ctx).ok, false);
});

test("cond operators: in / contains / is_empty / exists", () => {
  const p = profile({ purchases: { skus: ["ai-credit.small"] } });
  const ctx = context();
  assert.equal(evaluateRules({ cond: { field: "plan.slug", op: "in", value: ["free", "starter"] } }, p, ctx).ok, true);
  assert.equal(evaluateRules({ cond: { field: "plan.slug", op: "not_in", value: ["pro"] } }, p, ctx).ok, true);
  assert.equal(evaluateRules({ cond: { field: "purchases.skus", op: "contains", value: "ai-credit.small" } }, p, ctx).ok, true);
  assert.equal(evaluateRules({ cond: { field: "purchases.skus", op: "not_contains", value: "wallet.topup" } }, p, ctx).ok, true);
  assert.equal(evaluateRules({ cond: { field: "purchases.skus", op: "is_empty" } }, p, ctx).ok, false);
  assert.equal(evaluateRules({ cond: { field: "plan.slug", op: "exists" } }, p, ctx).ok, true);
  assert.equal(evaluateRules({ cond: { field: "nope.missing", op: "not_exists" } }, p, ctx).ok, true);
});

test("composition: all / any / not", () => {
  const p = profile();
  const ctx = context();
  assert.equal(
    evaluateRules(
      {
        all: [
          { cond: { field: "plan.isFree", op: "eq", value: true } },
          { cond: { field: "sites.count", op: "gte", value: 2 } },
        ],
      },
      p,
      ctx
    ).ok,
    true
  );
  assert.equal(
    evaluateRules(
      {
        all: [
          { cond: { field: "plan.isFree", op: "eq", value: true } },
          { cond: { field: "sites.count", op: "gte", value: 99 } },
        ],
      },
      p,
      ctx
    ).ok,
    false
  );
  assert.equal(
    evaluateRules(
      {
        any: [
          { cond: { field: "sites.count", op: "gte", value: 99 } },
          { cond: { field: "ai.utilizationPct", op: "gte", value: 80 } },
        ],
      },
      p,
      ctx
    ).ok,
    true
  );
  assert.equal(
    evaluateRules({ not: { cond: { field: "plan.isFree", op: "eq", value: true } } }, p, ctx).ok,
    false
  );
});

test("context.* fields resolve from the placement context", () => {
  const ctx = context({ domainExpiresInDays: 12, domainName: "example.com" });
  const p = profile();
  assert.equal(
    evaluateRules({ cond: { field: "context.domainExpiresInDays", op: "lte", value: 30 } }, p, ctx).ok,
    true
  );
  // missing context field → condition fails (safe default)
  assert.equal(
    evaluateRules({ cond: { field: "context.domainExpiresInDays", op: "lte", value: 30 } }, p, context()).ok,
    false
  );
});

test("contextMatched flag only fires on positively matched context rules", () => {
  const ctx = context({ domainExpiresInDays: 5 });
  const p = profile();
  assert.equal(
    evaluateRules({ cond: { field: "context.domainExpiresInDays", op: "lte", value: 30 } }, p, ctx)
      .contextMatched,
    true
  );
  assert.equal(
    evaluateRules({ cond: { field: "plan.isFree", op: "eq", value: true } }, p, ctx).contextMatched,
    false
  );
  assert.equal(
    evaluateRules({ not: { cond: { field: "context.domainExpiresInDays", op: "gt", value: 99 } } }, p, ctx)
      .contextMatched,
    false
  );
});

test("empty/absent rules match everything", () => {
  const p = profile();
  const ctx = context();
  assert.equal(evaluateRules(null, p, ctx).ok, true);
  assert.equal(evaluateRules(undefined, p, ctx).ok, true);
  assert.equal(evaluateRules({}, p, ctx).ok, true);
});

test("validateRules rejects malformed trees", () => {
  assert.equal(validateRules(null).ok, true);
  assert.equal(validateRules({ cond: { field: "plan.slug", op: "eq", value: "free" } }).ok, true);
  assert.equal(validateRules("nope").ok, false);
  assert.equal(validateRules({}).ok, false);
  assert.equal(validateRules({ cond: { field: "plan.slug", op: "wat", value: 1 } }).ok, false);
  assert.equal(validateRules({ cond: { field: "", op: "eq", value: 1 } }).ok, false);
  assert.equal(validateRules({ cond: { field: "x", op: "in", value: "nope" } }).ok, false);
  assert.equal(validateRules({ cond: { field: "x", op: "eq" } }).ok, false);
  assert.equal(validateRules({ all: [{ cond: { field: "x", op: "eq", value: 1 } }, { all: [{ all: [{ all: [{ all: [{ all: [{ all: [{ cond: { field: "x", op: "eq", value: 1 } } ] } ] } ] } ] } ] } ] } ] }).ok, false, "depth limit");
  assert.equal(
    validateRules({ cond: { field: "x", op: "eq", value: 1 }, all: [] } as never).ok,
    false,
    "exactly one combinator"
  );
});

test("getRuleField dotted walk", () => {
  const p = profile();
  const ctx = context({ siteId: "s9" });
  assert.equal(getRuleField(p, ctx, "plan.slug"), "free");
  assert.equal(getRuleField(p, ctx, "ai.monthTokens"), 42000);
  assert.equal(getRuleField(p, ctx, "context.siteId"), "s9");
  assert.equal(getRuleField(p, ctx, "no.such.path"), undefined);
});

// ─── operator + combinator edge cases (audit §1) ────────────────────────────

test("numeric comparisons reject non-numeric operands (predictable false)", () => {
  const p = profile();
  const ctx = context();
  assert.equal(evaluateRules({ cond: { field: "plan.slug", op: "gt", value: 5 } }, p, ctx).ok, false);
  assert.equal(evaluateRules({ cond: { field: "sites.count", op: "gte", value: "2" } }, p, ctx).ok, true, "string numbers coerce");
  assert.equal(evaluateRules({ cond: { field: "sites.count", op: "lt", value: "abc" } }, p, ctx).ok, false);
});

test("in / not_in / contains / not_contains across arrays and strings", () => {
  const p = profile({ purchases: { skus: ["ai-credit.small", "ssl.pack"] } });
  const ctx = context();
  assert.equal(evaluateRules({ cond: { field: "purchases.skus", op: "contains", value: "ssl.pack" } }, p, ctx).ok, true);
  assert.equal(evaluateRules({ cond: { field: "purchases.skus", op: "contains", value: "nope" } }, p, ctx).ok, false);
  assert.equal(evaluateRules({ cond: { field: "purchases.skus", op: "not_contains", value: "nope" } }, p, ctx).ok, true);
  // `in`/`not_in` are scalar-in-list ops — array membership is `contains`.
  assert.equal(evaluateRules({ cond: { field: "plan.slug", op: "in", value: ["free", "starter"] } }, p, ctx).ok, true);
  assert.equal(evaluateRules({ cond: { field: "plan.slug", op: "not_in", value: ["starter"] } }, p, ctx).ok, true);
});

test("exists / not_exists / is_empty / not_empty semantics", () => {
  const p = profile({ plan: { slug: null, isFree: true, priceUsdCents: 0, sitesLimit: 1, agentTokenQuota: 1 } });
  const ctx = context();
  assert.equal(evaluateRules({ cond: { field: "plan.slug", op: "not_exists" } }, p, ctx).ok, true);
  assert.equal(evaluateRules({ cond: { field: "plan.slug", op: "exists" } }, p, ctx).ok, false);
  assert.equal(evaluateRules({ cond: { field: "purchases.skus", op: "is_empty" } }, p, ctx).ok, true);
  assert.equal(evaluateRules({ cond: { field: "purchases.skus", op: "not_empty" } }, p, ctx).ok, false);
});

test("NOT negates; negated context conditions never grant the ranking boost", () => {
  const p = profile();
  const ctxDomain = context({ domainExpiresInDays: 5 });
  const r = evaluateRules({ not: { cond: { field: "context.domainExpiresInDays", op: "lte", value: 30 } } }, p, ctxDomain);
  assert.equal(r.ok, false);
  assert.equal(r.contextMatched, false);
  const r2 = evaluateRules({ not: { cond: { field: "sites.count", op: "gte", value: 99 } } }, p, ctxDomain);
  assert.equal(r2.ok, true);
  assert.equal(r2.contextMatched, false);
});

test("contextMatched propagates out of all/any wrappers", () => {
  const p = profile();
  const ctxDomain = context({ domainExpiresInDays: 5 });
  const r = evaluateRules(
    { all: [{ cond: { field: "sites.count", op: "gte", value: 1 } }, { cond: { field: "context.domainExpiresInDays", op: "lte", value: 30 } }] },
    p, ctxDomain
  );
  assert.equal(r.ok, true);
  assert.equal(r.contextMatched, true);
});

test("loose equality: numbers coerce, booleans coerce, rest strict", () => {
  const p = profile();
  const ctx = context();
  assert.equal(evaluateRules({ cond: { field: "sites.count", op: "eq", value: "2" } }, p, ctx).ok, true);
  assert.equal(evaluateRules({ cond: { field: "plan.isFree", op: "eq", value: "true" } }, p, ctx).ok, true);
  assert.equal(evaluateRules({ cond: { field: "plan.isFree", op: "eq", value: false } }, p, ctx).ok, false);
});
