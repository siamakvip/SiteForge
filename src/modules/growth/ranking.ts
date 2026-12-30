// Rule-based ranking (spec §8). Deterministic, transparent scoring — no
// randomness ("از نمایش تصادفی و بدون کنترل خودداری کن"). The shape is a
// linear score so a predictive model can replace `scoreOffer` later without
// touching the pipeline.

import type { OfferCounters, ScoredOffer } from "./types";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

// Weights (spec §8 factors, phase 1 subset).
const W_PRIORITY = 100; // manual admin priority dominates
const W_ESSENTIAL = 400; // product notices outrank all marketing
const W_CONTEXT = 30; // a positively matched context.* rule
const W_FRESH = 10; // recently published
const PENALTY_DISMISSED_EVER = 20; // dismissed before (even outside the window)
const PENALTY_IMPRESSION_LIFETIME = 4; // fatigue, capped at 5 impressions
const PENALTY_IMPRESSION_24H = 2; // same-day fatigue, capped at 5

export function scoreOffer(input: {
  offer: { essential: boolean; priority: number; startAt: Date | null };
  counters: OfferCounters;
  contextMatched: boolean;
  now: Date;
}): number {
  const { offer, counters, contextMatched, now } = input;
  let score = offer.priority * W_PRIORITY;
  if (offer.essential) score += W_ESSENTIAL;
  if (contextMatched) score += W_CONTEXT;
  if (offer.startAt && now.getTime() - offer.startAt.getTime() <= 7 * DAY_MS) score += W_FRESH;
  if (counters.dismissedBefore) score -= PENALTY_DISMISSED_EVER;
  score -= Math.min(counters.lifetimeImpressions, 5) * PENALTY_IMPRESSION_LIFETIME;
  score -= Math.min(counters.impressions24h, 5) * PENALTY_IMPRESSION_24H;
  return score;
}

/** Stable descending sort — equal scores tie-break by slug (deterministic). */
export function rankOffers(scored: ScoredOffer[]): ScoredOffer[] {
  return [...scored].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.offer.slug < b.offer.slug ? -1 : a.offer.slug > b.offer.slug ? 1 : 0;
  });
}

export const RANKING_HOUR_MS = HOUR_MS;
