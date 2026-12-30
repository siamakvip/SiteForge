// Growth & Offers Engine — shared types + placement registry.
//
// The engine's decision pipeline is split so every decision layer is a PURE
// function (rules / segments / eligibility / ranking / frequency) that unit
// tests can exercise without Prisma. DB orchestration lives in service.ts.

export type RuleOp =
  | "eq"
  | "ne"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "in"
  | "not_in"
  | "contains"
  | "not_contains"
  | "exists"
  | "not_exists"
  | "is_empty"
  | "not_empty";

export type RuleCond = { field: string; op: RuleOp; value?: unknown };

/** Composable targeting rule tree — AND/OR/NOT over conditions. */
export type RuleNode = {
  all?: RuleNode[];
  any?: RuleNode[];
  not?: RuleNode;
  cond?: RuleCond;
};

export type AudienceSpec = {
  segments?: string[];
  rules?: RuleNode;
};

export type FrequencyCaps = {
  perDay?: number;
  perWeek?: number;
  cooldownHours?: number;
  dismissDays?: number;
};

// ─── Placement registry ──────────────────────────────────────────────────────
// Phase 1 placements are operational; later phases are registered here so the
// structure is ready without UI/API churn (spec §5/§15).

export type PlacementId =
  | "dashboard"
  | "dashboard_recommended"
  | "domain_search"
  | "domain_detail"
  | "profile_billing"
  | "checkout"
  | "notifications"
  | "wizard";

export const GROWTH_PLACEMENTS: Record<
  PlacementId,
  { phase: 1 | 2 | 3; label: string; hint: string }
> = {
  dashboard: { phase: 1, label: "Dashboard", hint: "Special offer card on the dashboard home" },
  dashboard_recommended: { phase: 1, label: "Dashboard — Recommended for You", hint: "Up to a few ranked suggestion cards" },
  domain_search: { phase: 1, label: "Domain search", hint: "Inline suggestion beside the domain search flow" },
  domain_detail: { phase: 1, label: "Domain detail", hint: "Context-aware banner (renewal reminders, essential offers)" },
  profile_billing: { phase: 1, label: "Profile & billing", hint: "Side services / plan / credit offers on the billing page" },
  checkout: { phase: 1, label: "Checkout", hint: "Informational only — never mutates order amounts" },
  notifications: { phase: 2, label: "Notifications", hint: "Notification center + email (phase 2)" },
  wizard: { phase: 3, label: "Site wizard", hint: "Step-relevant offers only (phase 3 — wizard stays untouched)" },
};

export const PLACEMENT_IDS = Object.keys(GROWTH_PLACEMENTS) as PlacementId[];

export function isPlacement(value: unknown): value is PlacementId {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(GROWTH_PLACEMENTS, value);
}

// ─── Customer profile (read from REAL system data — no parallel copies) ──────

export type GrowthCustomerProfile = {
  userId: string;
  locale: string;
  accountAgeDays: number;
  marketingOptIn: boolean;
  plan: {
    slug: string | null;
    isFree: boolean;
    priceUsdCents: number | null;
    sitesLimit: number | null;
    agentTokenQuota: number | null;
  };
  subscriptionStatus: string | null;
  subscriptionPastDue: boolean;
  pastDueInvoices: number;
  sites: { count: number; publishedCount: number; customDomainCount: number };
  domains: { count: number; expiringWithin30: number; withAutoRenew: number; names: string[] };
  ai: { monthTokens: number; quota: number; utilizationPct: number };
  wallet: { usdSpendableMinor: number; hasBalance: boolean };
  purchases: { skus: string[] };
};

/** Request-scoped context a placement can enrich (own domain/site ids only). */
export type GrowthContext = {
  placement: PlacementId;
  domainId: string | null;
  domainName: string | null;
  domainExpiresInDays: number | null;
  siteId: string | null;
};

// ─── Engine inputs/outputs ───────────────────────────────────────────────────

/** Offer row as the pure pipeline consumes it (parsed JSON already applied). */
export type OfferCandidate = {
  id: string;
  slug: string;
  type: string;
  campaignId: string | null;
  /** null = no campaign; false = campaign paused/draft/finished/out of window. */
  campaignActive: boolean | null;
  titleEn: string;
  titleFa: string;
  descEn: string | null;
  descFa: string | null;
  icon: string | null;
  ctaEn: string | null;
  ctaFa: string | null;
  ctaHref: string | null;
  productKind: string;
  productSku: string | null;
  productRef: string | null;
  repurchasable: boolean;
  /** DB-verified product linkage (catalog product active / plan exists). */
  productAvailable: boolean;
  essential: boolean;
  priority: number;
  startAt: Date | null;
  maxImpressions: number | null;
  audience: AudienceSpec | null;
  exclusion: RuleNode | null;
  frequency: FrequencyCaps | null;
  /** campaign-level cap override (spec §10) — wins over offer frequency. */
  campaignFrequency: FrequencyCaps | null;
};

/** Per-(customer, offer) counters + derived event-window stats. */
export type OfferCounters = {
  lifetimeImpressions: number;
  impressions24h: number;
  impressions7d: number;
  lastImpressionAt: Date | null;
  dismissedUntil: Date | null;
  dismissedBefore: boolean;
};

export type DropReason =
  | "campaign_paused"
  | "product_unavailable"
  | "consent"
  | "past_due"
  | "owned"
  | "audience"
  | "excluded"
  | "cap_lifetime"
  | "cap_day"
  | "cap_week"
  | "cap_cooldown"
  | "dismissed"
  | "global_cap"
  | "ranked_out";

export type ScoredOffer = {
  offer: OfferCandidate;
  counters: OfferCounters;
  matchedSegments: string[];
  contextMatched: boolean;
  score: number;
};

export type ServedOfferDTO = {
  eventId: string;
  id: string;
  slug: string;
  type: string;
  title: string;
  description: string | null;
  icon: string | null;
  cta: { label: string; href: string } | null;
  essential: boolean;
};

export type ServeOutcome = {
  served: Array<{ offer: OfferCandidate; eventId: string; matchedSegments: string[] }>;
  dropped: Array<{ offer: OfferCandidate; reason: DropReason; matchedSegments: string[] }>;
};
