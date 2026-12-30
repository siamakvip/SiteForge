// Growth engine service — DB orchestration on top of the pure decision
// layers. This is the ONLY module the offer API, event API and admin API
// talk to, so every customer-facing surface shares one central offer
// pipeline (spec §1: no page may implement its own offer logic).

import { db } from "@/lib/db";
import { randomUUID } from "node:crypto";
import { growthErr } from "./errors";
import { evaluateRules } from "./rules";
import { matchesSegment } from "./segments";
import { PER_PAGE_LIMIT_DEFAULT, PER_PAGE_LIMIT_MAX, coerceFrequency } from "./frequency";
import { selectOffers, type EligibilitySegment } from "./eligibility";
import { assembleOfferCounters, type ServedAgg, type WindowAgg } from "./counters";
import { recordGrowthAudit } from "./audit";
import { writeServeOutcome, recordInteraction, type InteractionType } from "./tracking";
import { validateOfferInput, validateSegmentInput, validateCampaignInput, canTransitionCampaign } from "./validation";
import { validateRules } from "./rules";
import { buildCustomerProfile, buildGrowthContext } from "./profile";
import { GROWTH_PLACEMENTS, PLACEMENT_IDS } from "./types";

/** DB handle that works for both the plain client and a transaction client. */
type DbLike = Pick<
  import("@/generated/prisma/client").Prisma.TransactionClient,
  "growthOfferState" | "growthEvent"
>;

const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;
import type {
  AudienceSpec,
  OfferCandidate,
  OfferCounters,
  PlacementId,
  RuleNode,
  ServedOfferDTO,
  ServeOutcome,
} from "./types";

// ─── row → candidate mapping ─────────────────────────────────────────────────

type OfferRow = {
  id: string;
  slug: string;
  type: string;
  campaignId: string | null;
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
  essential: boolean;
  priority: number;
  startAt: Date | null;
  maxImpressions: number | null;
  audienceJson: unknown;
  exclusionJson: unknown;
  frequencyJson: unknown;
  campaign: { status: string; startAt: Date | null; endAt: Date | null; frequencyJson: unknown } | null;
};

function parseAudience(raw: unknown): AudienceSpec | null {
  if (raw === null || raw === undefined || typeof raw !== "object" || Array.isArray(raw)) return null;
  const a = raw as { segments?: unknown; rules?: unknown };
  const spec: AudienceSpec = {
    ...(Array.isArray(a.segments) ? { segments: a.segments.filter((s): s is string => typeof s === "string") } : {}),
    ...(a.rules && typeof a.rules === "object" ? { rules: a.rules as RuleNode } : {}),
  };
  return spec.segments?.length || spec.rules ? spec : null;
}

function isCampaignLive(c: { status: string; startAt: Date | null; endAt: Date | null }, now: Date): boolean {
  if (c.status !== "ACTIVE" && c.status !== "SCHEDULED") return false;
  if (c.startAt && c.startAt.getTime() > now.getTime()) return false;
  if (c.endAt && c.endAt.getTime() <= now.getTime()) return false;
  return true;
}

// ─── serve-time defensive rule validation (0.18.0, fail-closed) ─────────────
//
// Admin input is validated at WRITE time, but DB rows can still hold broken
// rule trees (older versions, manual edits, partial imports). Rules are
// therefore re-validated at SERVE time:
//   - an invalid audience/exclusion rule drops ONLY that candidate
//     (`rule_error`) — never the whole placement (fail-closed per offer);
//   - an invalid segment definition excludes just that segment;
//   - each first occurrence is logged (once per offer/segment per process)
//     and surfaced to admins via listOffersAdmin/listSegmentsAdmin
//     (`ruleValid`/`ruleError`) and the preview drop reasons.

const ruleWarned = new Set<string>();
function warnRuleErrorOnce(kind: string, id: string, error: string): void {
  const key = `${kind}:${id}`;
  if (ruleWarned.has(key)) return;
  ruleWarned.add(key);
  console.warn(`[growth] rule_error on ${kind} ${id} — candidate dropped (fail-closed): ${error}`);
}

/** Structural check used at serve time — null/absent rules are valid (always-true). */
function serveTimeRuleError(node: unknown): string | null {
  if (node === null || node === undefined) return null;
  const check = validateRules(node);
  return check.ok ? null : check.error;
}

export type SanitizedServeInput = {
  candidates: OfferCandidate[];
  segments: EligibilitySegment[];
  preDropped: Array<{ offer: OfferCandidate; reason: string; matchedSegments: string[] }>;
};

/**
 * Drop candidates with structurally invalid rule JSON (fail-closed) and strip
 * invalid segment definitions. Pure — unit-tested directly.
 */
export function sanitizeServeInput(
  candidates: OfferCandidate[],
  segments: EligibilitySegment[]
): SanitizedServeInput {
  const kept: OfferCandidate[] = [];
  const preDropped: SanitizedServeInput["preDropped"] = [];
  for (const offer of candidates) {
    const audienceError = serveTimeRuleError(offer.audience?.rules);
    const exclusionError = serveTimeRuleError(offer.exclusion);
    if (audienceError || exclusionError) {
      warnRuleErrorOnce("offer", offer.id, exclusionError ? `exclusion: ${exclusionError}` : `audience: ${audienceError}`);
      preDropped.push({ offer, reason: "rule_error", matchedSegments: [] });
      continue;
    }
    kept.push(offer);
  }
  const validSegments: EligibilitySegment[] = [];
  for (const seg of segments) {
    const err = serveTimeRuleError(seg.definition);
    if (err) {
      warnRuleErrorOnce("segment", seg.slug, err);
      continue;
    }
    validSegments.push(seg);
  }
  return { candidates: kept, segments: validSegments, preDropped };
}

function toCandidate(row: OfferRow, now: Date, productAvailable: boolean): OfferCandidate {
  return {
    id: row.id,
    slug: row.slug,
    type: row.type,
    campaignId: row.campaignId,
    campaignActive: row.campaign ? isCampaignLive(row.campaign, now) : null,
    titleEn: row.titleEn,
    titleFa: row.titleFa,
    descEn: row.descEn,
    descFa: row.descFa,
    icon: row.icon,
    ctaEn: row.ctaEn,
    ctaFa: row.ctaFa,
    ctaHref: row.ctaHref,
    productKind: row.productKind,
    productSku: row.productSku,
    productRef: row.productRef,
    repurchasable: row.repurchasable,
    productAvailable,
    essential: row.essential,
    priority: row.priority,
    startAt: row.startAt,
    maxImpressions: row.maxImpressions,
    audience: parseAudience(row.audienceJson),
    exclusion: (row.exclusionJson ?? null) as RuleNode | null,
    frequency: coerceFrequency(row.frequencyJson),
    campaignFrequency: row.campaign ? coerceFrequency(row.campaign.frequencyJson) : null,
  };
}

// ─── DTO building ────────────────────────────────────────────────────────────

function offerTitle(offer: OfferCandidate, locale: string): string {
  return locale === "fa" ? offer.titleFa : offer.titleEn;
}

function offerDesc(offer: OfferCandidate, locale: string): string | null {
  const desc = locale === "fa" ? offer.descFa : offer.descEn;
  return desc && desc.trim() !== "" ? desc : null;
}

function offerCtaLabel(offer: OfferCandidate, locale: string): string | null {
  const label = locale === "fa" ? offer.ctaFa : offer.ctaEn;
  return label && label.trim() !== "" ? label : null;
}

function withGrowthRef(href: string, eventId: string): string {
  const sep = href.includes("?") ? "&" : "?";
  return `${href}${sep}growth=${encodeURIComponent(eventId)}`;
}

export function buildServedDTO(offer: OfferCandidate, eventId: string, locale: string): ServedOfferDTO {
  const href = offer.ctaHref ? withGrowthRef(offer.ctaHref, eventId) : null;
  return {
    eventId,
    id: offer.id,
    slug: offer.slug,
    type: offer.type,
    title: offerTitle(offer, locale),
    description: offerDesc(offer, locale),
    icon: offer.icon,
    cta: href ? { label: offerCtaLabel(offer, locale) ?? "", href } : null,
    essential: offer.essential,
  };
}

// ─── serve pipeline (customer-facing) ────────────────────────────────────────

export type ServeRequest = {
  userId: string;
  locale: string;
  placement: string;
  limit?: number;
  domainId?: string | null;
  siteId?: string | null;
  /** Dry-run (admin preview): identical pipeline, ZERO event writes. */
  dryRun?: boolean;
  /** Restrict evaluation to a single offer (admin preview of one offer). */
  offerId?: string | null;
};

export type ServeResult = {
  offers: ServedOfferDTO[];
  sessionId: string;
  dropped: Array<{ slug: string; reason: string }>;
  profileSummary: {
    planSlug: string | null;
    isFree: boolean;
    sites: number;
    customDomains: number;
    domains: number;
    aiUtilizationPct: number;
    marketingOptIn: boolean;
  };
};

export async function servePlacement(req: ServeRequest): Promise<ServeResult> {
  const now = new Date();
  const limit = Math.min(
    Math.max(1, Math.floor(req.limit ?? PER_PAGE_LIMIT_DEFAULT) || PER_PAGE_LIMIT_DEFAULT),
    PER_PAGE_LIMIT_MAX
  );

  const profile = await buildCustomerProfile(req.userId);
  const context = await buildGrowthContext(req.placement as PlacementId, req.userId, {
    domainId: req.domainId ?? null,
    siteId: req.siteId ?? null,
  });

  // Candidates: cheap DB-side filters only (status, placement, date window).
  const rows = (await db.growthOffer.findMany({
    where: {
      ...(req.offerId ? { id: req.offerId } : {}),
      status: "ACTIVE",
      placements: { has: req.placement },
      OR: [{ startAt: null }, { startAt: { lte: now } }],
      AND: [{ OR: [{ endAt: null }, { endAt: { gt: now } }] }],
    },
    include: {
      campaign: { select: { status: true, startAt: true, endAt: true, frequencyJson: true } },
    },
    orderBy: [{ priority: "desc" }, { slug: "asc" }],
    take: 100,
  })) as unknown as OfferRow[];

  // Product availability — verified against the REAL catalog/plans, batched.
  const skus = [...new Set(rows.filter((r) => r.productKind === "catalog" && r.productSku).map((r) => r.productSku!))];
  const planSlugs = [...new Set(rows.filter((r) => r.productKind === "plan" && r.productRef).map((r) => r.productRef!))];
  const [catalogRows, planRows] = await Promise.all([
    skus.length > 0
      ? db.catalogProduct.findMany({ where: { sku: { in: skus } }, select: { sku: true, active: true } })
      : Promise.resolve([] as { sku: string; active: boolean }[]),
    planSlugs.length > 0
      ? db.plan.findMany({ where: { slug: { in: planSlugs } }, select: { slug: true, active: true } })
      : Promise.resolve([] as { slug: string; active: boolean }[]),
  ]);
  const activeSkus = new Set(catalogRows.filter((p) => p.active).map((p) => p.sku));
  const activePlanSlugs = new Set(planRows.filter((p) => p.active).map((p) => p.slug));
  const productAvailableFor = (r: OfferRow): boolean => {
    if (r.productKind === "catalog") return r.productSku ? activeSkus.has(r.productSku) : false;
    if (r.productKind === "plan") return r.productRef ? activePlanSlugs.has(r.productRef) : false;
    return true; // "none" and "domain" need no extra check
  };

  const candidates = rows.map((r) => toCandidate(r, now, productAvailableFor(r)));

  // Active segment definitions (system + custom, same evaluation path).
  const segmentRows = await db.growthSegment.findMany({
    where: { active: true },
    select: { slug: true, definitionJson: true },
  });
  const segments: EligibilitySegment[] = segmentRows.map((s) => ({
    slug: s.slug,
    definition: s.definitionJson as RuleNode,
  }));

  // Defensive serve-time rule validation (fail-closed per candidate).
  const sanitized = sanitizeServeInput(candidates, segments);
  const validCandidates = sanitized.candidates;
  const segmentsForEval = sanitized.segments;

  // Candidate ids for the counter loads.
  const offerIds = validCandidates.map((c) => c.id);

  const buildResult = (o: ServeOutcome, sid: string): ServeResult => ({
    offers: o.served.map((s) => buildServedDTO(s.offer, s.eventId, req.locale)),
    sessionId: sid,
    dropped: [
      ...sanitized.preDropped.map((d) => ({ slug: d.offer.slug, reason: d.reason })),
      ...o.dropped.map((d) => ({ slug: d.offer.slug, reason: d.reason })),
    ],
    profileSummary: {
      planSlug: profile.plan.slug,
      isFree: profile.plan.isFree,
      sites: profile.sites.count,
      customDomains: profile.sites.customDomainCount,
      domains: profile.domains.count,
      aiUtilizationPct: profile.ai.utilizationPct,
      marketingOptIn: profile.marketingOptIn,
    },
  });

  // Dry-run (admin preview): same pipeline, zero writes, no lock taken.
  if (req.dryRun) {
    const { counters, servedTodayOfferIds } = await loadServeState(db, req.userId, offerIds, now);
    const outcome: ServeOutcome = selectOffers({
      placement: req.placement as PlacementId,
      offers: validCandidates,
      profile,
      context,
      segments: segmentsForEval,
      counters,
      servedTodayOfferIds,
      now,
      limit,
    });
    // Preview eventIds are placeholder-only (never posted back by the admin UI).
    for (const s of outcome.served) s.eventId = `preview-${randomUUID()}`;
    return buildResult(outcome, randomUUID());
  }

  // Live serve path \u2014 the read-counters \u2192 select \u2192 write-SERVED section is
  // serialized per customer with a Postgres advisory lock (audit \u00a72): parallel
  // tabs/devices cannot interleave between the cap check and the SERVED
  // reservation write, so per-offer caps and the global daily cap hold exactly.
  const sessionId = randomUUID();
  const outcome: ServeOutcome = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`growth:serve:${req.userId}`}))`;
    const { counters, servedTodayOfferIds } = await loadServeState(tx, req.userId, offerIds, now);
    const selected = selectOffers({
      placement: req.placement as PlacementId,
      offers: validCandidates,
      profile,
      context,
      segments: segmentsForEval,
      counters,
      servedTodayOfferIds,
      now,
      limit,
    });
    for (const s of selected.served) s.eventId = randomUUID();
    await writeServeOutcome(
      {
        customerId: req.userId,
        placement: req.placement as PlacementId,
        sessionId,
        served: selected.served,
        dropped: selected.dropped,
      },
      tx
    );
    return selected;
  });

  return buildResult(outcome, sessionId);
}

/**
 * Per-customer cap state for the candidates at hand: GrowthOfferState rows
 * plus GrowthEvent window aggregates. SERVED rows act as RESERVATIONS (see
 * assembleOfferCounters) so every serve reserves its cap slot and async
 * impression beacons can never push caps past their limits (audit \u00a72).
 */
async function loadServeState(
  client: DbLike,
  userId: string,
  offerIds: string[],
  now: Date
): Promise<{ counters: Map<string, OfferCounters>; servedTodayOfferIds: Set<string> }> {
  const [states, gImp24, gImp7, gSrv24, gSrv7, gSrvAll, servedToday] = await Promise.all([
    offerIds.length > 0
      ? client.growthOfferState.findMany({
          where: { customerId: userId, offerId: { in: offerIds } },
          select: { offerId: true, impressions: true, lastImpressionAt: true, lastDismissAt: true, dismissedUntil: true },
        })
      : Promise.resolve([] as Array<{ offerId: string; impressions: number; lastImpressionAt: Date | null; lastDismissAt: Date | null; dismissedUntil: Date | null }>),
    offerIds.length > 0
      ? client.growthEvent.groupBy({
          by: ["offerId"],
          where: { customerId: userId, type: "IMPRESSION", offerId: { in: offerIds }, createdAt: { gte: new Date(now.getTime() - DAY_MS) } },
          _count: { _all: true },
        })
      : Promise.resolve([] as { offerId: string; _count: { _all: number } }[]),
    offerIds.length > 0
      ? client.growthEvent.groupBy({
          by: ["offerId"],
          where: { customerId: userId, type: "IMPRESSION", offerId: { in: offerIds }, createdAt: { gte: new Date(now.getTime() - WEEK_MS) } },
          _count: { _all: true },
        })
      : Promise.resolve([] as { offerId: string; _count: { _all: number } }[]),
    offerIds.length > 0
      ? client.growthEvent.groupBy({
          by: ["offerId"],
          where: { customerId: userId, type: "SERVED", offerId: { in: offerIds }, createdAt: { gte: new Date(now.getTime() - DAY_MS) } },
          _count: { _all: true },
        })
      : Promise.resolve([] as { offerId: string; _count: { _all: number } }[]),
    offerIds.length > 0
      ? client.growthEvent.groupBy({
          by: ["offerId"],
          where: { customerId: userId, type: "SERVED", offerId: { in: offerIds }, createdAt: { gte: new Date(now.getTime() - WEEK_MS) } },
          _count: { _all: true },
        })
      : Promise.resolve([] as { offerId: string; _count: { _all: number } }[]),
    offerIds.length > 0
      ? client.growthEvent.groupBy({
          by: ["offerId"],
          where: { customerId: userId, type: "SERVED", offerId: { in: offerIds } },
          _count: { _all: true },
          _max: { createdAt: true },
        })
      : Promise.resolve([] as { offerId: string; _count: { _all: number }; _max: { createdAt: Date | null } }[]),
    client.growthEvent.findMany({
      where: {
        customerId: userId,
        type: "SERVED",
        createdAt: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) },
      },
      select: { offerId: true },
      distinct: ["offerId"],
    }),
  ]);

  const counters = assembleOfferCounters({
    states,
    imp24h: gImp24.map((g): WindowAgg => ({ offerId: g.offerId, n: g._count._all })),
    imp7d: gImp7.map((g): WindowAgg => ({ offerId: g.offerId, n: g._count._all })),
    served24h: gSrv24.map((g): WindowAgg => ({ offerId: g.offerId, n: g._count._all })),
    served7d: gSrv7.map((g): WindowAgg => ({ offerId: g.offerId, n: g._count._all })),
    servedAllTime: gSrvAll.map((g): ServedAgg => ({ offerId: g.offerId, n: g._count._all, lastServedAt: g._max.createdAt })),
  });
  return { counters, servedTodayOfferIds: new Set(servedToday.map((s) => s.offerId)) };
}




// ─── interactions (customer-facing) ──────────────────────────────────────────

export async function handleInteraction(input: {
  userId: string;
  eventId: string;
  type: InteractionType;
}) {
  return recordInteraction({ customerId: input.userId, eventId: input.eventId, type: input.type });
}

// ─── admin: offers ───────────────────────────────────────────────────────────

type OfferAdminRow = Awaited<ReturnType<typeof db.growthOffer.findFirst>> & Record<string, unknown>;

function serializeOffer(row: NonNullable<OfferAdminRow>, metrics: Record<string, number>) {
  return {
    id: row.id,
    slug: row.slug,
    type: row.type,
    status: row.status,
    campaignId: row.campaignId,
    titleEn: row.titleEn,
    titleFa: row.titleFa,
    descEn: row.descEn,
    descFa: row.descFa,
    internalNote: row.internalNote,
    icon: row.icon,
    productKind: row.productKind,
    productSku: row.productSku,
    productRef: row.productRef,
    repurchasable: row.repurchasable,
    placements: row.placements,
    audienceJson: row.audienceJson,
    exclusionJson: row.exclusionJson,
    priority: row.priority,
    essential: row.essential,
    essentialReason: row.essentialReason,
    startAt: row.startAt?.toISOString() ?? null,
    endAt: row.endAt?.toISOString() ?? null,
    maxImpressions: row.maxImpressions,
    frequencyJson: row.frequencyJson,
    ctaEn: row.ctaEn,
    ctaFa: row.ctaFa,
    ctaHref: row.ctaHref,
    discountJson: row.discountJson,
    conversionGoal: row.conversionGoal,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    metrics,
  };
}

export async function listOffersAdmin(opts: { status?: string; type?: string } = {}) {
  const rows = await db.growthOffer.findMany({
    where: {
      ...(opts.status ? { status: opts.status as never } : {}),
      ...(opts.type ? { type: opts.type as never } : {}),
    },
    include: { campaign: { select: { slug: true, status: true } } },
    orderBy: [{ priority: "desc" }, { slug: "asc" }],
    take: 200,
  });
  const ids = rows.map((r) => r.id);
  const grouped = ids.length
    ? await db.growthEvent.groupBy({
        by: ["offerId", "type"],
        where: { offerId: { in: ids } },
        _count: { _all: true },
      })
    : [];
  const metricsByOffer = new Map<string, Record<string, number>>();
  for (const g of grouped) {
    const m = metricsByOffer.get(g.offerId) ?? {};
    m[g.type.toLowerCase()] = g._count._all;
    metricsByOffer.set(g.offerId, m);
  }
  return rows.map((r) => {
    const { campaign, ...rest } = r;
    const serialized = serializeOffer(rest as NonNullable<OfferAdminRow>, metricsByOffer.get(r.id) ?? {});
    // Admin-visible rule health (0.18.0): the serve path fails closed on
    // structurally invalid rule JSON — admins see exactly which rows are
    // broken BEFORE customers ever hit them.
    const audienceError = r.audienceJson && typeof r.audienceJson === "object"
      ? serveTimeRuleError((r.audienceJson as { rules?: unknown }).rules)
      : null;
    const exclusionError = serveTimeRuleError(r.exclusionJson);
    const ruleError = exclusionError ? `exclusion: ${exclusionError}` : audienceError ? `audience: ${audienceError}` : null;
    return {
      ...serialized,
      ruleValid: ruleError === null,
      ruleError,
      campaignSlug: campaign?.slug ?? null,
      campaignStatus: campaign?.status ?? null,
    };
  });
}

// ─── admin: essential offers control (0.18.0) ────────────────────────────────

/**
 * Essential-offer oversight: every essential offer with its DOCUMENTED reason
 * and its real share of the served funnel (7 days). Guards against silent
 * marketing bypass — a marketing-type offer can no longer BECOME essential
 * (validation.ts enforces the type gate), and this report makes the essential
 * footprint auditable at a glance.
 */
export async function essentialOffersAdmin() {
  const now = new Date();
  const since7 = new Date(now.getTime() - 7 * 86_400_000);
  const [offers, servedByOffer7, totalServed7] = await Promise.all([
    db.growthOffer.findMany({ where: { essential: true }, orderBy: [{ priority: "desc" }, { slug: "asc" }] }),
    db.growthEvent.groupBy({
      by: ["offerId"],
      where: { type: "SERVED", createdAt: { gte: since7 } },
      _count: { _all: true },
    }),
    db.growthEvent.count({ where: { type: "SERVED", createdAt: { gte: since7 } } }),
  ]);
  const servedMap = new Map(servedByOffer7.map((g) => [g.offerId, g._count._all]));
  return {
    windowDays: 7,
    totalServed7,
    offers: offers.map((o) => {
      const served7 = servedMap.get(o.id) ?? 0;
      return {
        id: o.id,
        slug: o.slug,
        type: o.type,
        status: o.status,
        essentialReason: o.essentialReason,
        priority: o.priority,
        served7,
        sharePct: totalServed7 > 0 ? Math.round((served7 / totalServed7) * 10000) / 100 : 0,
      };
    }),
  };
}

async function assertProductLinkage(value: Record<string, unknown>) {
  const kind = value.productKind as string | undefined;
  if (kind === "catalog") {
    const sku = value.productSku as string;
    const product = await db.catalogProduct.findUnique({ where: { sku }, select: { active: true } });
    if (!product || !product.active) throw growthErr.productMissing(`catalog:${sku}`);
  } else if (kind === "plan") {
    const slug = value.productRef as string | undefined;
    if (slug) {
      const plan = await db.plan.findUnique({ where: { slug }, select: { active: true } });
      if (!plan || !plan.active) throw growthErr.productMissing(`plan:${slug}`);
    }
  }
}

export async function createOfferAdmin(input: Record<string, unknown>, actorId: string) {
  const checked = validateOfferInput(input);
  if (!checked.ok) throw Object.assign(new Error("GROWTH_INVALID"), { code: "GROWTH_INVALID", fieldErrors: checked.errors });
  const value = checked.value;
  await assertProductLinkage(value);
  try {
    const row = await db.growthOffer.create({
      data: {
        slug: value.slug as string,
        type: value.type as never,
        status: (value.status ?? "DRAFT") as never,
        campaignId: (value.campaignId as string | null | undefined) ?? null,
        titleEn: value.titleEn as string,
        titleFa: value.titleFa as string,
        descEn: (value.descEn as string | undefined) ?? null,
        descFa: (value.descFa as string | undefined) ?? null,
        internalNote: (value.internalNote as string | undefined) ?? null,
        icon: (value.icon as string | undefined) ?? null,
        productKind: (value.productKind as string) ?? "none",
        productSku: (value.productSku as string | undefined) ?? null,
        productRef: (value.productRef as string | undefined) ?? null,
        repurchasable: (value.repurchasable as boolean | undefined) ?? false,
        placements: value.placements as string[],
        audienceJson: (value.audienceJson ?? null) as never,
        exclusionJson: (value.exclusionJson ?? null) as never,
        priority: (value.priority as number | undefined) ?? 0,
        essential: (value.essential as boolean | undefined) ?? false,
        essentialReason: (value.essentialReason as string | null | undefined) ?? null,
        startAt: (value.startAt as Date | null | undefined) ?? null,
        endAt: (value.endAt as Date | null | undefined) ?? null,
        maxImpressions: (value.maxImpressions as number | null | undefined) ?? null,
        frequencyJson: (value.frequencyJson ?? null) as never,
        ctaEn: (value.ctaEn as string | undefined) ?? null,
        ctaFa: (value.ctaFa as string | undefined) ?? null,
        ctaHref: (value.ctaHref as string | undefined) ?? null,
        discountJson: (value.discountJson ?? null) as never,
        conversionGoal: (value.conversionGoal ?? null) as never,
        createdById: actorId,
      },
    });
    await recordGrowthAudit({ actorId, action: "offer.create", targetType: "offer", targetId: row.id, detail: { slug: row.slug } });
    return serializeOffer(row as unknown as NonNullable<OfferAdminRow>, {});
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") throw growthErr.slugTaken(String(value.slug));
    throw e;
  }
}

export async function updateOfferAdmin(id: string, input: Record<string, unknown>, actorId: string) {
  const existing = await db.growthOffer.findUnique({ where: { id } });
  if (!existing) throw growthErr.notFound("OFFER");
  if (existing.status === "ARCHIVED") throw growthErr.conflict("OFFER_ARCHIVED");

  // Merge patch onto the existing row, then validate the FULL record so
  // cross-field rules (date order, product linkage) always hold.
  const mergedRaw: Record<string, unknown> = {
    slug: existing.slug,
    type: existing.type,
    status: existing.status,
    titleEn: existing.titleEn,
    titleFa: existing.titleFa,
    descEn: existing.descEn,
    descFa: existing.descFa,
    internalNote: existing.internalNote,
    icon: existing.icon,
    productKind: existing.productKind,
    productSku: existing.productSku,
    productRef: existing.productRef,
    repurchasable: existing.repurchasable,
    placements: existing.placements,
    audienceJson: existing.audienceJson,
    exclusionJson: existing.exclusionJson,
    priority: existing.priority,
    essential: existing.essential,
    essentialReason: existing.essentialReason,
    startAt: existing.startAt?.toISOString() ?? null,
    endAt: existing.endAt?.toISOString() ?? null,
    maxImpressions: existing.maxImpressions,
    frequencyJson: existing.frequencyJson,
    ctaEn: existing.ctaEn,
    ctaFa: existing.ctaFa,
    ctaHref: existing.ctaHref,
    discountJson: existing.discountJson,
    conversionGoal: existing.conversionGoal,
    campaignId: existing.campaignId,
    ...input,
  };
  const checked = validateOfferInput(mergedRaw);
  if (!checked.ok) throw Object.assign(new Error("GROWTH_INVALID"), { code: "GROWTH_INVALID", fieldErrors: checked.errors });
  const value = checked.value;
  await assertProductLinkage(value);

  try {
    const row = await db.growthOffer.update({
      where: { id },
      data: {
        ...(value.slug !== undefined ? { slug: value.slug as string } : {}),
        ...(value.type !== undefined ? { type: value.type as never } : {}),
        ...(value.status !== undefined ? { status: value.status as never } : {}),
        campaignId: (value.campaignId as string | null | undefined) ?? null,
        titleEn: value.titleEn as string,
        titleFa: value.titleFa as string,
        descEn: (value.descEn as string | null | undefined) ?? null,
        descFa: (value.descFa as string | null | undefined) ?? null,
        internalNote: (value.internalNote as string | null | undefined) ?? null,
        icon: (value.icon as string | null | undefined) ?? null,
        productKind: (value.productKind as string) ?? "none",
        productSku: (value.productSku as string | null | undefined) ?? null,
        productRef: (value.productRef as string | null | undefined) ?? null,
        ...(value.repurchasable !== undefined ? { repurchasable: value.repurchasable as boolean } : {}),
        placements: value.placements as string[],
        audienceJson: (value.audienceJson ?? null) as never,
        exclusionJson: (value.exclusionJson ?? null) as never,
        ...(value.priority !== undefined ? { priority: value.priority as number } : {}),
        ...(value.essential !== undefined ? { essential: value.essential as boolean } : {}),
        ...(value.essentialReason !== undefined ? { essentialReason: value.essentialReason as string | null } : {}),
        startAt: (value.startAt as Date | null | undefined) ?? null,
        endAt: (value.endAt as Date | null | undefined) ?? null,
        maxImpressions: (value.maxImpressions as number | null | undefined) ?? null,
        frequencyJson: (value.frequencyJson ?? null) as never,
        ctaEn: (value.ctaEn as string | null | undefined) ?? null,
        ctaFa: (value.ctaFa as string | null | undefined) ?? null,
        ctaHref: (value.ctaHref as string | null | undefined) ?? null,
        discountJson: (value.discountJson ?? null) as never,
        conversionGoal: (value.conversionGoal ?? null) as never,
      },
    });
    await recordGrowthAudit({
      actorId,
      action: value.status !== undefined && value.status !== existing.status ? "offer.status" : "offer.update",
      targetType: "offer",
      targetId: row.id,
      detail: {
        status: row.status,
        from: existing.status,
        ...(value.essential !== undefined && value.essential !== existing.essential
          ? { essentialFrom: existing.essential, essentialTo: value.essential, essentialReason: value.essentialReason ?? existing.essentialReason ?? null }
          : {}),
      },
    });
    return serializeOffer(row as unknown as NonNullable<OfferAdminRow>, {});
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") throw growthErr.slugTaken(String(value.slug));
    throw e;
  }
}

export async function deleteOfferAdmin(id: string, actorId: string) {
  const existing = await db.growthOffer.findUnique({ where: { id }, select: { id: true, slug: true, _count: { select: { events: true } } } });
  if (!existing) throw growthErr.notFound("OFFER");
  if (existing._count.events > 0) throw growthErr.offerHasEvents(existing.slug);
  await db.growthOffer.delete({ where: { id } });
  await recordGrowthAudit({ actorId, action: "offer.delete", targetType: "offer", targetId: id, detail: { slug: existing.slug } });
  return { deleted: true };
}

// ─── admin: segments ─────────────────────────────────────────────────────────

function serializeSegment(row: {
  id: string; slug: string; nameEn: string; nameFa: string;
  descriptionEn: string | null; descriptionFa: string | null;
  isSystem: boolean; active: boolean; definitionJson: unknown;
  createdAt: Date; updatedAt: Date;
}) {
  return {
    id: row.id, slug: row.slug, nameEn: row.nameEn, nameFa: row.nameFa,
    descriptionEn: row.descriptionEn, descriptionFa: row.descriptionFa,
    isSystem: row.isSystem, active: row.active, definitionJson: row.definitionJson,
    createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listSegmentsAdmin() {
  const rows = await db.growthSegment.findMany({ orderBy: [{ isSystem: "desc" }, { slug: "asc" }] });
  return rows.map(serializeSegment);
}

export async function createSegmentAdmin(input: Record<string, unknown>, actorId: string) {
  const checked = validateSegmentInput(input);
  if (!checked.ok) throw Object.assign(new Error("GROWTH_INVALID"), { code: "GROWTH_INVALID", fieldErrors: checked.errors });
  const value = checked.value;
  try {
    const row = await db.growthSegment.create({
      data: {
        slug: value.slug as string,
        nameEn: value.nameEn as string,
        nameFa: value.nameFa as string,
        descriptionEn: (value.descriptionEn as string | undefined) ?? null,
        descriptionFa: (value.descriptionFa as string | undefined) ?? null,
        active: (value.active as boolean | undefined) ?? true,
        isSystem: false,
        definitionJson: value.definitionJson as never,
      },
    });
    await recordGrowthAudit({ actorId, action: "segment.create", targetType: "segment", targetId: row.id, detail: { slug: row.slug } });
    return serializeSegment(row);
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") throw growthErr.slugTaken(String(value.slug));
    throw e;
  }
}

export async function updateSegmentAdmin(id: string, input: Record<string, unknown>, actorId: string) {
  const existing = await db.growthSegment.findUnique({ where: { id } });
  if (!existing) throw growthErr.notFound("SEGMENT");
  const checked = validateSegmentInput(input, { partial: true });
  if (!checked.ok) throw Object.assign(new Error("GROWTH_INVALID"), { code: "GROWTH_INVALID", fieldErrors: checked.errors });
  const value = checked.value;
  if (existing.isSystem) {
    // System segments: copy/description editable, definition + slug frozen.
    delete value.slug;
    delete value.definitionJson;
  }
  const row = await db.growthSegment.update({
    where: { id },
    data: {
      ...(value.slug !== undefined ? { slug: value.slug as string } : {}),
      ...(value.nameEn !== undefined ? { nameEn: value.nameEn as string } : {}),
      ...(value.nameFa !== undefined ? { nameFa: value.nameFa as string } : {}),
      ...(value.descriptionEn !== undefined ? { descriptionEn: value.descriptionEn as string | null } : {}),
      ...(value.descriptionFa !== undefined ? { descriptionFa: value.descriptionFa as string | null } : {}),
      ...(value.active !== undefined ? { active: value.active as boolean } : {}),
      ...(value.definitionJson !== undefined ? { definitionJson: value.definitionJson as never } : {}),
    },
  });
  await recordGrowthAudit({ actorId, action: "segment.update", targetType: "segment", targetId: id, detail: { slug: row.slug } });
  return serializeSegment(row);
}

export async function deleteSegmentAdmin(id: string, actorId: string) {
  const existing = await db.growthSegment.findUnique({ where: { id }, select: { slug: true, isSystem: true } });
  if (!existing) throw growthErr.notFound("SEGMENT");
  if (existing.isSystem) throw growthErr.segmentSystem();
  await db.growthSegment.delete({ where: { id } });
  await recordGrowthAudit({ actorId, action: "segment.delete", targetType: "segment", targetId: id, detail: { slug: existing.slug } });
  return { deleted: true };
}

// ─── admin: campaigns ────────────────────────────────────────────────────────

function serializeCampaign(row: {
  id: string; slug: string; name: string; description: string | null;
  status: string; conversionGoal: string | null;
  startAt: Date | null; endAt: Date | null; frequencyJson: unknown;
  createdAt: Date; updatedAt: Date; _count?: { offers: number };
}) {
  return {
    id: row.id, slug: row.slug, name: row.name, description: row.description,
    status: row.status, conversionGoal: row.conversionGoal,
    startAt: row.startAt?.toISOString() ?? null,
    endAt: row.endAt?.toISOString() ?? null,
    frequencyJson: row.frequencyJson,
    offerCount: row._count?.offers ?? undefined,
    createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listCampaignsAdmin() {
  const rows = await db.growthCampaign.findMany({
    include: { _count: { select: { offers: true } } },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(serializeCampaign);
}

/** Shared offer-membership sync (spec §10: campaigns carry their offers). */
async function syncCampaignOffers(campaignId: string, ids: string[]) {
  await db.$transaction([
    db.growthOffer.updateMany({
      where: { campaignId, id: { notIn: ids } },
      data: { campaignId: null },
    }),
    ...(ids.length > 0
      ? [db.growthOffer.updateMany({ where: { id: { in: ids } }, data: { campaignId } })]
      : []),
  ]);
}

export async function createCampaignAdmin(input: Record<string, unknown>, actorId: string) {
  const checked = validateCampaignInput(input);
  if (!checked.ok) throw Object.assign(new Error("GROWTH_INVALID"), { code: "GROWTH_INVALID", fieldErrors: checked.errors });
  const value = checked.value;
  try {
    const row = await db.growthCampaign.create({
      data: {
        slug: value.slug as string,
        name: value.name as string,
        description: (value.description as string | undefined) ?? null,
        status: (value.status ?? "DRAFT") as never,
        conversionGoal: (value.conversionGoal ?? null) as never,
        startAt: (value.startAt as Date | null | undefined) ?? null,
        endAt: (value.endAt as Date | null | undefined) ?? null,
        frequencyJson: (value.frequencyJson ?? null) as never,
      },
    });
    if (Array.isArray(value.offerIds)) {
      await syncCampaignOffers(row.id, value.offerIds as string[]);
    }
    await recordGrowthAudit({ actorId, action: "campaign.create", targetType: "campaign", targetId: row.id, detail: { slug: row.slug } });
    const fresh = await db.growthCampaign.findUnique({
      where: { id: row.id },
      include: { _count: { select: { offers: true } } },
    });
    return serializeCampaign(fresh ?? row);
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") throw growthErr.slugTaken(String(value.slug));
    throw e;
  }
}

export async function updateCampaignAdmin(id: string, input: Record<string, unknown>, actorId: string) {
  const existing = await db.growthCampaign.findUnique({ where: { id } });
  if (!existing) throw growthErr.notFound("CAMPAIGN");
  const checked = validateCampaignInput(input, { partial: true });
  if (!checked.ok) throw Object.assign(new Error("GROWTH_INVALID"), { code: "GROWTH_INVALID", fieldErrors: checked.errors });
  const value = checked.value;

  if (value.status !== undefined && value.status !== existing.status) {
    if (!canTransitionCampaign(existing.status, value.status as string)) {
      throw growthErr.campaignTransition(existing.status, String(value.status));
    }
  }

  const row = await db.growthCampaign.update({
    where: { id },
    data: {
      ...(value.name !== undefined ? { name: value.name as string } : {}),
      ...(value.description !== undefined ? { description: value.description as string | null } : {}),
      ...(value.status !== undefined ? { status: value.status as never } : {}),
      ...(value.conversionGoal !== undefined ? { conversionGoal: value.conversionGoal as never } : {}),
      ...(value.startAt !== undefined ? { startAt: value.startAt as Date | null } : {}),
      ...(value.endAt !== undefined ? { endAt: value.endAt as Date | null } : {}),
      ...(value.frequencyJson !== undefined ? { frequencyJson: value.frequencyJson as never } : {}),
    },
  });

  if (Array.isArray(value.offerIds)) {
    await syncCampaignOffers(id, value.offerIds as string[]);
  }

  await recordGrowthAudit({
    actorId,
    action: value.status !== undefined && value.status !== existing.status ? "campaign.status" : "campaign.update",
    targetType: "campaign",
    targetId: id,
    detail: { status: row.status, from: existing.status },
  });
  return serializeCampaign(row);
}

// ─── analytics (spec §11) ────────────────────────────────────────────────────

export type AnalyticsRow = {
  key: string;
  label: string | null;
  eligible: number;
  served: number;
  impressions: number;
  uniqueReach: number;
  clicks: number;
  ctr: number | null;
  dismissed: number;
  dismissalRate: number | null;
  conversions: number;
  conversionRate: number | null;
  revenueMinor: string;
};

export type AnalyticsResult = {
  from: string;
  to: string;
  groupBy: string;
  /** Number of events actually scanned in the window. */
  scanned: number;
  /** True when the scan hit the 50k safety bound — older rows were NOT read. */
  truncated: boolean;
  totals: Omit<AnalyticsRow, "key" | "label">;
  rows: AnalyticsRow[];
};

export async function growthAnalytics(opts: {
  from?: string;
  to?: string;
  groupBy?: string;
}): Promise<AnalyticsResult> {
  const to = opts.to ? new Date(opts.to) : new Date();
  const from = opts.from ? new Date(opts.from) : new Date(to.getTime() - 30 * 86_400_000);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) throw growthErr.invalid("RANGE");
  const groupBy = ["offer", "campaign", "placement", "segment"].includes(opts.groupBy ?? "")
    ? (opts.groupBy as string)
    : "offer";

  const events = await db.growthEvent.findMany({
    where: { createdAt: { gte: from, lte: to } },
    select: {
      type: true, offerId: true, campaignId: true, placement: true,
      segments: true, customerId: true, conversionValueMinor: true, currency: true,
      detailReason: true,
    },
    take: 50000,
    orderBy: { createdAt: "asc" },
  });

  // Offer labels for the offer grouping (admin UI readability).
  const offerIds = [...new Set(events.map((e) => e.offerId).filter((v): v is string => Boolean(v)))];
  const offerRows = offerIds.length
    ? await db.growthOffer.findMany({ where: { id: { in: offerIds } }, select: { id: true, slug: true } })
    : [];
  const offerLabels = new Map(offerRows.map((o) => [o.id, o.slug]));

  type Bucket = {
    eligible: number; served: number; impressions: number; clicks: number;
    dismissed: number; conversions: number; revenueMinor: number;
    customers: Set<string>;
  };
  const newBucket = (): Bucket => ({
    eligible: 0, served: 0, impressions: 0, clicks: 0,
    dismissed: 0, conversions: 0, revenueMinor: 0, customers: new Set(),
  });
  const buckets = new Map<string, Bucket>();

  const keyFor = (e: (typeof events)[number]): string[] => {
    switch (groupBy) {
      case "campaign":
        return [e.campaignId ?? "none"];
      case "placement":
        return [e.placement];
      case "segment":
        return e.segments.length > 0 ? e.segments : ["none"];
      default:
        return [e.offerId];
    }
  };

  const totals = newBucket();
  for (const e of events) {
    const value = e.conversionValueMinor ? Number(e.conversionValueMinor) : 0;
    const bump = (b: Bucket) => {
      switch (e.type) {
        case "ELIGIBLE": b.eligible += 1; break;
        case "SERVED": b.served += 1; b.customers.add(e.customerId); break;
        case "IMPRESSION": b.impressions += 1; b.customers.add(e.customerId); break;
        case "CLICK": b.clicks += 1; b.customers.add(e.customerId); break;
        case "DISMISSED": b.dismissed += 1; break;
        case "CONVERTED":
          // Reverted conversions (full refund) stay in the DB for history but
          // are EXCLUDED from conversion/revenue metrics (0.18.0 refund policy).
          if (e.detailReason?.startsWith("reverted:")) break;
          b.conversions += 1;
          b.revenueMinor += value;
          break;
      }
    };
    bump(totals);
    for (const k of keyFor(e)) bump(buckets.get(k) ?? buckets.set(k, newBucket()).get(k)!);
  }

  const toRow = (key: string, b: Bucket, label: string | null): AnalyticsRow => ({
    key,
    label,
    eligible: b.eligible,
    served: b.served,
    impressions: b.impressions,
    uniqueReach: b.customers.size,
    clicks: b.clicks,
    ctr: b.impressions > 0 ? round2(b.clicks / b.impressions) : null,
    dismissed: b.dismissed,
    dismissalRate: b.impressions > 0 ? round2(b.dismissed / b.impressions) : null,
    conversions: b.conversions,
    conversionRate: b.clicks > 0 ? round2(b.conversions / b.clicks) : null,
    revenueMinor: String(b.revenueMinor),
  });

  const rows = [...buckets.entries()]
    .map(([key, b]) => toRow(key, b, offerLabels.get(key) ?? null))
    .sort((a, b) => b.impressions - a.impressions);

  const t = toRow("__total__", totals, null);
  return {
    from: from.toISOString(),
    to: to.toISOString(),
    groupBy,
    scanned: events.length,
    truncated: events.length >= 50_000,
    totals: {
      eligible: t.eligible, served: t.served, impressions: t.impressions,
      uniqueReach: t.uniqueReach, clicks: t.clicks, ctr: t.ctr,
      dismissed: t.dismissed, dismissalRate: t.dismissalRate,
      conversions: t.conversions, conversionRate: t.conversionRate,
      revenueMinor: t.revenueMinor,
    },
    rows,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// ─── overview + preview ──────────────────────────────────────────────────────

export async function growthOverview() {
  const now = new Date();
  const since7 = new Date(now.getTime() - 7 * 86_400_000);
  const [activeOffers, totalSegments, activeCampaigns, totals7, topOffers] = await Promise.all([
    db.growthOffer.count({ where: { status: "ACTIVE" } }),
    db.growthSegment.count({ where: { active: true } }),
    db.growthCampaign.count({ where: { status: { in: ["ACTIVE", "SCHEDULED"] } } }),
    growthAnalytics({ from: since7.toISOString(), to: now.toISOString(), groupBy: "offer" }),
    db.growthEvent.groupBy({
      by: ["offerId"],
      where: { type: "IMPRESSION", createdAt: { gte: since7 } },
      _count: { _all: true },
      orderBy: { _count: { offerId: "desc" } },
      take: 5,
    }),
  ]);

  return {
    activeOffers,
    totalSegments,
    activeCampaigns,
    last7: totals7.totals,
    topOffers: topOffers.map((t) => ({ offerId: t.offerId, impressions: t._count._all })),
    placements: PLACEMENT_IDS.map((id) => ({ id, ...GROWTH_PLACEMENTS[id] })),
  };
}

/**
 * Admin preview — the SAME pipeline as the customer API with dryRun: true
 * (zero event writes). Previews against the admin's own profile by default or
 * against a real customer profile when `email` is given (admin scope).
 */
export async function previewPlacement(input: {
  placement: string;
  adminUserId: string;
  email?: string | null;
  limit?: number;
  offerId?: string | null;
}): Promise<ServeResult & { previewedFor: string }> {
  let userId = input.adminUserId;
  if (input.email) {
    const user = await db.user.findUnique({ where: { email: input.email }, select: { id: true } });
    if (!user) throw growthErr.notFound("USER");
    userId = user.id;
  }
  const result = await servePlacement({
    userId,
    locale: "en",
    placement: input.placement,
    limit: input.limit,
    dryRun: true,
    offerId: input.offerId ?? null,
  });
  return { ...result, previewedFor: userId };
}
