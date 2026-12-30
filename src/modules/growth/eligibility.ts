// Eligibility + selection pipeline (spec §4, §7, §8) — PURE: no DB access.
// Order of gates is fixed so contradictory rules resolve predictably:
//   campaign → product availability → consent → past-due guard → ownership
//   → audience → exclusion (deny ALWAYS wins) → frequency caps → global daily
//   cap → ranking (take top N; the rest drop as ranked_out).
// Past-due customers: marketing offers are suppressed unless the offer itself
// targets the past-due segment (the debt-recovery offer IS the priority) or
// the offer is an essential product notice.

import { evaluateRules } from "./rules";
import { PAST_DUE_SEGMENT_SLUG } from "./segments";
import { matchesSegment } from "./segments";
import { GLOBAL_DAILY_OFFER_CAP, checkCaps, resolveFrequency } from "./frequency";
import { rankOffers, scoreOffer } from "./ranking";
import type {
  DropReason,
  GrowthContext,
  GrowthCustomerProfile,
  OfferCandidate,
  OfferCounters,
  RuleNode,
  ScoredOffer,
  ServeOutcome,
} from "./types";

export type EligibilitySegment = { slug: string; definition: RuleNode };

export type EligibilityInput = {
  placement: GrowthContext["placement"];
  offers: OfferCandidate[];
  profile: GrowthCustomerProfile;
  context: GrowthContext;
  segments: EligibilitySegment[];
  /** offerId → per-customer counters + event-window stats. */
  counters: Map<string, OfferCounters>;
  /** offerIds already served today (global cap is on DISTINCT offers). */
  servedTodayOfferIds: Set<string>;
  now: Date;
  limit: number;
};

const EMPTY_COUNTERS: OfferCounters = {
  lifetimeImpressions: 0,
  impressions24h: 0,
  impressions7d: 0,
  lastImpressionAt: null,
  dismissedUntil: null,
  dismissedBefore: false,
};

function countersFor(input: EligibilityInput, offerId: string): OfferCounters {
  return input.counters.get(offerId) ?? EMPTY_COUNTERS;
}

/** Built-in ownership suppression (spec §4: "اگر همین سرویس را خریده…"). */
export function isOwnedRepeatOffer(
  offer: OfferCandidate,
  profile: GrowthCustomerProfile
): boolean {
  if (offer.repurchasable) return false;
  if (offer.productKind === "catalog") {
    return offer.productSku !== null && profile.purchases.skus.includes(offer.productSku);
  }
  if (offer.productKind === "plan") {
    // Already on this exact plan — an upgrade offer for the CURRENT plan is noise.
    return offer.productRef !== null && profile.plan.slug === offer.productRef;
  }
  return false;
}

function audienceMatches(
  offer: OfferCandidate,
  input: EligibilityInput,
  matchedSegments: string[]
): { ok: boolean; contextMatched: boolean } {
  const audience = offer.audience;
  if (!audience || (!audience.segments?.length && !audience.rules)) {
    return { ok: true, contextMatched: false }; // no audience configured → everyone
  }
  let contextMatched = false;
  if (audience.rules) {
    const r = evaluateRules(audience.rules, input.profile, input.context);
    contextMatched = r.contextMatched;
    if (r.ok) return { ok: true, contextMatched };
  }
  if (audience.segments?.length) {
    for (const slug of audience.segments) {
      const seg = input.segments.find((s) => s.slug === slug);
      if (seg && matchesSegment(seg.definition, input.profile, input.context)) {
        matchedSegments.push(slug);
        return { ok: true, contextMatched };
      }
    }
  }
  return { ok: false, contextMatched };
}

/**
 * Full selection pipeline. Returns the offers to serve (≤ limit) plus every
 * dropped candidate with its deterministic reason (analytics funnel input).
 */
export function selectOffers(input: EligibilityInput): ServeOutcome {
  const served: ServeOutcome["served"] = [];
  const dropped: ServeOutcome["dropped"] = [];
  const scored: ScoredOffer[] = [];

  for (const offer of input.offers) {
    const counters = countersFor(input, offer.id);
    const matchedSegments: string[] = [];

    // 1. Campaign gate — a paused/draft/finished campaign silences its offers.
    if (offer.campaignActive === false) {
      dropped.push({ offer, reason: "campaign_paused", matchedSegments });
      continue;
    }

    // 2. Product availability gate (DB-verified upstream; stale rows drop here).
    if (!offer.productAvailable) {
      dropped.push({ offer, reason: "product_unavailable", matchedSegments });
      continue;
    }

    // 3. Marketing consent — essential product notices bypass it (spec §5D).
    if (!offer.essential && !input.profile.marketingOptIn) {
      dropped.push({ offer, reason: "consent", matchedSegments });
      continue;
    }

    // 3.5 Past-due financial guard (spec §4) — a customer with overdue debt is
    // never pitched new purchases. Essential product notices pass, and offers
    // whose audience EXPLICITLY includes the past-due segment (debt-recovery
    // campaigns) pass too — that offer IS the priority for them.
    const pastDue =
      input.profile.subscriptionPastDue || input.profile.pastDueInvoices > 0;
    if (
      pastDue &&
      !offer.essential &&
      !offer.audience?.segments?.includes(PAST_DUE_SEGMENT_SLUG)
    ) {
      dropped.push({ offer, reason: "past_due", matchedSegments });
      continue;
    }

    // 4. Ownership — never re-offer an owned product unless explicitly allowed.
    if (isOwnedRepeatOffer(offer, input.profile)) {
      dropped.push({ offer, reason: "owned", matchedSegments });
      continue;
    }

    // 5. Audience (segments OR explicit rules).
    const audience = audienceMatches(offer, input, matchedSegments);
    if (!audience.ok) {
      dropped.push({ offer, reason: "audience", matchedSegments });
      continue;
    }

    // 6. Exclusion rules — deny wins over every allow above (spec §4).
    if (offer.exclusion && evaluateRules(offer.exclusion, input.profile, input.context).ok) {
      dropped.push({ offer, reason: "excluded", matchedSegments });
      continue;
    }

    // 7. Frequency caps (per offer, per day/week, cooldown, dismissal).
    const caps = resolveFrequency(offer);
    const cap = checkCaps({ offer, caps, counters, now: input.now });
    if (!cap.ok) {
      dropped.push({ offer, reason: cap.reason ?? "cap_lifetime", matchedSegments });
      continue;
    }

    // 8. Global daily cap across distinct marketing offers (essential exempt).
    if (
      !offer.essential &&
      input.servedTodayOfferIds.size >= GLOBAL_DAILY_OFFER_CAP &&
      !input.servedTodayOfferIds.has(offer.id)
    ) {
      dropped.push({ offer, reason: "global_cap", matchedSegments });
      continue;
    }

    scored.push({
      offer,
      counters,
      matchedSegments,
      contextMatched: audience.contextMatched,
      score: scoreOffer({ offer, counters, contextMatched: audience.contextMatched, now: input.now }),
    });
  }

  // 9. Rank + take the top slice; the rest are eligible-but-ranked-out.
  const ranked = rankOffers(scored);
  const chosen = ranked.slice(0, Math.max(1, input.limit));
  for (const s of ranked.slice(Math.max(1, input.limit))) {
    dropped.push({ offer: s.offer, reason: "ranked_out", matchedSegments: s.matchedSegments });
  }

  for (const s of chosen) {
    served.push({
      offer: s.offer,
      eventId: "", // assigned by the service layer (event id = serve event id)
      matchedSegments: s.matchedSegments,
    });
  }

  return { served, dropped };
}
