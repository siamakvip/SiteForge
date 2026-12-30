// Frequency capping (spec §7). Pure checks over per-customer counters so unit
// tests cover every cap without a database. Defaults are deliberately
// conservative — the engine must never feel like intrusive advertising.

import type { DropReason, FrequencyCaps, OfferCandidate, OfferCounters } from "./types";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

export const DEFAULT_MARKETING_FREQUENCY: Required<FrequencyCaps> = {
  perDay: 3,
  perWeek: 10,
  cooldownHours: 6,
  dismissDays: 7,
};

// Essential offers (renewal/expiry reminders) are product notices, not ads:
// once a day at most by default.
export const DEFAULT_ESSENTIAL_FREQUENCY: Required<FrequencyCaps> = {
  perDay: 2,
  perWeek: 14,
  cooldownHours: 20,
  dismissDays: 3,
};

/** Global per-customer daily cap across DISTINCT marketing offers (spec §7). */
export const GLOBAL_DAILY_OFFER_CAP = 12;

/** Per-request / per-page limit (spec §7: "محدودیت تعداد پیشنهاد در هر صفحه"). */
export const PER_PAGE_LIMIT_DEFAULT = 3;
export const PER_PAGE_LIMIT_MAX = 8;

function positiveInt(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

/**
 * Effective caps: campaign-level override wins over the offer's own config
 * (spec §10: campaigns carry their own display limits); otherwise offer
 * frequency JSON over the essential/marketing defaults.
 */
export function resolveFrequency(offer: OfferCandidate): Required<FrequencyCaps> {
  return resolveFrequencyFromConfig(offer.campaignFrequency ?? offer.frequency, offer.essential);
}

/** Same resolution from a raw JSON column + essential flag (no full offer). */
export function resolveFrequencyFromConfig(
  raw: FrequencyCaps | null,
  essential: boolean
): Required<FrequencyCaps> {
  const defaults = essential ? DEFAULT_ESSENTIAL_FREQUENCY : DEFAULT_MARKETING_FREQUENCY;
  const source = raw ?? {};
  return {
    perDay: positiveInt(source.perDay, defaults.perDay),
    perWeek: positiveInt(source.perWeek, defaults.perWeek),
    // cooldownHours is the one cap where 0 is meaningful: it disables the
    // cooldown entirely (used by tests + short-window campaigns).
    cooldownHours: nonNegativeInt(source.cooldownHours, defaults.cooldownHours),
    dismissDays: positiveInt(source.dismissDays, defaults.dismissDays),
  };
}

function nonNegativeInt(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

export function coerceFrequency(raw: unknown): FrequencyCaps | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== "object" || Array.isArray(raw)) return null;
  const src = raw as Record<string, unknown>;
  const out: FrequencyCaps = {};
  for (const key of ["perDay", "perWeek", "cooldownHours", "dismissDays"] as const) {
    const n = Number(src[key]);
    if (src[key] === undefined || src[key] === null || !Number.isFinite(n)) continue;
    if (key === "cooldownHours") {
      if (n >= 0) out[key] = Math.floor(n); // 0 = disabled cooldown
    } else if (n > 0) {
      out[key] = Math.floor(n);
    }
  }
  return Object.keys(out).length > 0 ? out : null;
}

/**
 * All display caps for one offer. `essential` offers skip NOTHING here except
 * that their defaults are looser — dismissal is always respected (the customer
 * closed it on purpose), only consent/global marketing caps are bypassed
 * upstream in eligibility.ts.
 */
export function checkCaps(input: {
  offer: OfferCandidate;
  caps: Required<FrequencyCaps>;
  counters: OfferCounters;
  now: Date;
}): { ok: boolean; reason?: DropReason } {
  const { offer, caps, counters, now } = input;

  // Dismissal suppression window — strongest signal, checked first.
  if (counters.dismissedUntil && counters.dismissedUntil.getTime() > now.getTime()) {
    return { ok: false, reason: "dismissed" };
  }

  // Lifetime cap (offer column, per customer).
  if (offer.maxImpressions !== null && counters.lifetimeImpressions >= offer.maxImpressions) {
    return { ok: false, reason: "cap_lifetime" };
  }

  if (counters.impressions24h >= caps.perDay) return { ok: false, reason: "cap_day" };
  if (counters.impressions7d >= caps.perWeek) return { ok: false, reason: "cap_week" };

  const cooldownMs = caps.cooldownHours * HOUR_MS;
  if (
    counters.lastImpressionAt &&
    now.getTime() - counters.lastImpressionAt.getTime() < cooldownMs
  ) {
    return { ok: false, reason: "cap_cooldown" };
  }

  return { ok: true };
}

/** Dismissal suppression expiry for a dismiss interaction. */
export function dismissedUntilFor(caps: Required<FrequencyCaps>, now: Date): Date {
  return new Date(now.getTime() + caps.dismissDays * DAY_MS);
}
