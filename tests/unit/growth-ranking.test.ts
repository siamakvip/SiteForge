// Rule-based ranking (spec §8) — deterministic scoring, no randomness.
import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreOffer, rankOffers } from "../../src/modules/growth/ranking";
import type { OfferCounters, ScoredOffer } from "../../src/modules/growth/types";

const emptyCounters: OfferCounters = {
  lifetimeImpressions: 0, impressions24h: 0, impressions7d: 0,
  lastImpressionAt: null, dismissedUntil: null, dismissedBefore: false,
};

function makeScored(slug: string, overrides: Partial<ScoredOffer> = {}): ScoredOffer {
  return {
    offer: {
      id: slug, slug, type: "UPSELL", campaignId: null, campaignActive: null,
      titleEn: "t", titleFa: "t", descEn: null, descFa: null, icon: null,
      ctaEn: null, ctaFa: null, ctaHref: null,
      productKind: "none", productSku: null, productRef: null,
      repurchasable: false, productAvailable: true,
      essential: false, priority: 0, startAt: null, maxImpressions: null,
      audience: null, exclusion: null, frequency: null, campaignFrequency: null,
      ...(overrides.offer ?? {}),
    },
    counters: emptyCounters,
    matchedSegments: [],
    contextMatched: false,
    score: 0,
    ...overrides,
  };
}

test("priority dominates; equal priority ties break by slug", () => {
  const now = new Date("2026-12-31T12:00:00Z");
  const a = makeScored("alpha", { score: scoreOffer({ offer: { essential: false, priority: 2, startAt: null }, counters: emptyCounters, contextMatched: false, now }) });
  const b = makeScored("beta", { score: scoreOffer({ offer: { essential: false, priority: 1, startAt: null }, counters: emptyCounters, contextMatched: false, now }) });
  const c = makeScored("gamma", { score: scoreOffer({ offer: { essential: false, priority: 2, startAt: null }, counters: emptyCounters, contextMatched: false, now }) });
  const ranked = rankOffers([b, c, a]);
  assert.deepEqual(ranked.map((r) => r.offer.slug), ["alpha", "gamma", "beta"]);
});

test("essential outranks any marketing priority in the same band", () => {
  const now = new Date("2026-12-31T12:00:00Z");
  const essential = scoreOffer({ offer: { essential: true, priority: 0, startAt: null }, counters: emptyCounters, contextMatched: false, now });
  const highMarketing = scoreOffer({ offer: { essential: false, priority: 3, startAt: null }, counters: emptyCounters, contextMatched: false, now });
  assert.ok(essential > highMarketing, "essential (+400) beats priority-3 marketing (+300)");
});

test("freshness, context, dismissal and fatigue penalties apply", () => {
  const now = new Date("2026-12-31T12:00:00Z");
  const base = scoreOffer({ offer: { essential: false, priority: 0, startAt: null }, counters: emptyCounters, contextMatched: false, now });
  const fresh = scoreOffer({ offer: { essential: false, priority: 0, startAt: new Date(now.getTime() - 2 * 86_400_000) }, counters: emptyCounters, contextMatched: false, now });
  assert.equal(fresh - base, 10);

  const withCtx = scoreOffer({ offer: { essential: false, priority: 0, startAt: null }, counters: emptyCounters, contextMatched: true, now });
  assert.equal(withCtx - base, 30);

  const dismissed = scoreOffer({
    offer: { essential: false, priority: 0, startAt: null },
    counters: { ...emptyCounters, dismissedBefore: true },
    contextMatched: false,
    now,
  });
  assert.equal(base - dismissed, 20);

  const fatigued = scoreOffer({
    offer: { essential: false, priority: 0, startAt: null },
    counters: { ...emptyCounters, lifetimeImpressions: 5, impressions24h: 5 },
    contextMatched: false,
    now,
  });
  assert.equal(base - fatigued, 5 * 4 + 5 * 2);
});

test("score is stable across evaluations (no randomness)", () => {
  const now = new Date("2026-12-31T12:00:00Z");
  const offer = { essential: false, priority: 7, startAt: new Date(now.getTime() - 86_400_000) };
  const s1 = scoreOffer({ offer, counters: emptyCounters, contextMatched: true, now });
  const s2 = scoreOffer({ offer, counters: emptyCounters, contextMatched: true, now });
  assert.equal(s1, s2);
});
