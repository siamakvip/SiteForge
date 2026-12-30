// Coded growth errors — same machine-code contract as finance/domains.

export class GrowthError extends Error {
  constructor(
    public code: string,
    public detail?: string
  ) {
    super(code);
  }
}

export const growthErr = {
  invalid: (what: string) => new GrowthError(`GROWTH_${what}_INVALID`),
  notFound: (what: string) => new GrowthError(`GROWTH_${what}_NOT_FOUND`),
  conflict: (what: string) => new GrowthError(`GROWTH_${what}_CONFLICT`),
  forbidden: () => new GrowthError("GROWTH_FORBIDDEN"),
  rateLimited: () => new GrowthError("GROWTH_RATE_LIMITED"),
  slugTaken: (slug: string) => new GrowthError("GROWTH_SLUG_TAKEN", slug),
  segmentSystem: () => new GrowthError("GROWTH_SEGMENT_SYSTEM"),
  campaignTransition: (from: string, to: string) =>
    new GrowthError("GROWTH_CAMPAIGN_TRANSITION", `${from}->${to}`),
  offerHasEvents: (slug: string) => new GrowthError("GROWTH_OFFER_HAS_EVENTS", slug),
  rulesInvalid: (detail?: string) => new GrowthError("GROWTH_INVALID_RULES", detail),
  productMissing: (ref: string) => new GrowthError("GROWTH_PRODUCT_MISSING", ref),
  placementUnknown: (placement: string) => new GrowthError("GROWTH_PLACEMENT_UNKNOWN", placement),
  eventInvalid: (detail?: string) => new GrowthError("GROWTH_EVENT_INVALID", detail),
};
