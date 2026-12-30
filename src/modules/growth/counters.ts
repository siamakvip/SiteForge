// Per-customer counter assembly (pure) — merges GrowthOfferState rows with
// GrowthEvent aggregates for the serve pipeline.
//
// RESERVATION semantics (audit §2: parallel tabs/devices must never push caps
// past their limits): a SERVED row reserves a cap slot the moment the offer is
// handed out, before the async client impression beacon lands. Effective
// counters therefore take the MAX of the impression-derived value and the
// served-derived value — impressions can only confirm a reservation, never
// exceed it. The cooldown floor is derived the same way: lastServedAt raises
// lastImpressionAt so a burst of serves spaces itself out even if beacons are
// missing.

import type { OfferCounters } from "./types";

export type GrowthStateRow = {
  offerId: string;
  impressions: number;
  lastImpressionAt: Date | null;
  lastDismissAt: Date | null;
  dismissedUntil: Date | null;
};

export type WindowAgg = { offerId: string; n: number };

export type ServedAgg = { offerId: string; n: number; lastServedAt: Date | null };

export function assembleOfferCounters(input: {
  states: GrowthStateRow[];
  imp24h: WindowAgg[];
  imp7d: WindowAgg[];
  served24h: WindowAgg[];
  served7d: WindowAgg[];
  servedAllTime: ServedAgg[];
}): Map<string, OfferCounters> {
  const out = new Map<string, OfferCounters>();
  const empty = (): OfferCounters => ({
    lifetimeImpressions: 0,
    impressions24h: 0,
    impressions7d: 0,
    lastImpressionAt: null,
    dismissedUntil: null,
    dismissedBefore: false,
  });

  // State rows: lifetime impressions + dismissal/cooldown state.
  for (const s of input.states) {
    out.set(s.offerId, {
      lifetimeImpressions: s.impressions,
      impressions24h: 0,
      impressions7d: 0,
      lastImpressionAt: s.lastImpressionAt,
      dismissedUntil: s.dismissedUntil,
      dismissedBefore: s.lastDismissAt !== null,
    });
  }

  // Lifetime reservation: served count (all time) ≥ beacons that landed.
  for (const s of input.servedAllTime) {
    const c = out.get(s.offerId) ?? empty();
    c.lifetimeImpressions = Math.max(c.lifetimeImpressions, s.n);
    if (s.lastServedAt && (c.lastImpressionAt === null || s.lastServedAt.getTime() > c.lastImpressionAt.getTime())) {
      c.lastImpressionAt = s.lastServedAt;
    }
    out.set(s.offerId, c);
  }

  // Windowed reservations: max(impressions, served) per window.
  const bumpWindow = (field: "impressions24h" | "impressions7d", agg: WindowAgg[]) => {
    for (const a of agg) {
      const c = out.get(a.offerId) ?? empty();
      c[field] = Math.max(c[field], a.n);
      out.set(a.offerId, c);
    }
  };
  bumpWindow("impressions24h", input.imp24h);
  bumpWindow("impressions24h", input.served24h);
  bumpWindow("impressions7d", input.imp7d);
  bumpWindow("impressions7d", input.served7d);

  return out;
}
