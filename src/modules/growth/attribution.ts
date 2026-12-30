// Growth ↔ Finance attribution bridge (0.18.0).
//
// Responsibility contract (docs/GROWTH-FINANCE-INTEGRATION.md):
//   - Growth owns Event, Offer, Campaign, Attribution (this file).
//   - Finance owns Order, Invoice, Payment, Wallet, Refund, Ledger.
//   - NO money logic lives here: valueMinor/currency are analytics copies
//     written from the settled order — Finance's snapshots stay the single
//     financial source of truth.
//
// Policy (documented, admin-configurable via Setting.growthAttributionWindowHours):
//   - A SERVED event is claimable by THE SAME customer within the window
//     (default 72h) when an ORDER is created with `growth=<eventId>`.
//   - Last click wins per order: a later PENDING claim replaces an earlier one
//     (both belong to the same, ownership-validated customer).
//   - One SERVED event converts at most once ever (servedEventId @unique).
//   - Conversion finalizes ONLY on a fully-paid order (Finance settlement
//     path) — returning from a payment page is never a conversion.
//   - Cancelled order → PENDING claim released (event stays claimable in
//     window); full refund → conversion REVERTED; partial refund keeps the
//     conversion (revenue reporting reads Finance's refundedMinor for net).
//   - Attribution NEVER fails an order: every entry point is fail-safe and
//     rejected claims are returned as `{ applied: false, reason }` for the
//     caller to log/audit.
//
// Every DB path is idempotent and concurrency-safe via unique constraints
// (servedEventId; (orderType, orderId)) — parallel orders, retried order
// creations and duplicate settlement calls cannot double-convert.

import { db } from "@/lib/db";

type Tx = import("@/generated/prisma/client").Prisma.TransactionClient;

/**
 * Any client that owns the growth tables. `claimAttribution` accepts a
 * transaction client (it runs INSIDE the order-create transaction);
 * finalize/revert/release always run POST-COMMIT against the global db —
 * they never open a nested transaction.
 */
type DbLike = Pick<
  Tx,
  "growthAttribution" | "growthEvent" | "growthOffer" | "setting"
>;

export const ATTRIBUTION_ORDER_TYPES = ["finance_order", "domain_order"] as const;
export type AttributionOrderType = (typeof ATTRIBUTION_ORDER_TYPES)[number];

export const DEFAULT_ATTRIBUTION_WINDOW_HOURS = 72;
export const MAX_ATTRIBUTION_WINDOW_HOURS = 8760; // ≤ 1 year

// ─── pure policy helpers (unit-tested, no DB) ────────────────────────────────

/** Clamp the admin-configured claim window; invalid values fall back to default. */
export function resolveAttributionWindowHours(setting: number | null | undefined): number {
  if (setting === null || setting === undefined || !Number.isFinite(setting)) {
    return DEFAULT_ATTRIBUTION_WINDOW_HOURS;
  }
  const n = Math.floor(setting);
  if (n < 0) return DEFAULT_ATTRIBUTION_WINDOW_HOURS;
  return Math.min(n, MAX_ATTRIBUTION_WINDOW_HOURS);
}

/** True when the served event is still within its claim window. */
export function eventWithinClaimWindow(createdAt: Date, now: Date, windowHours: number): boolean {
  return now.getTime() - createdAt.getTime() <= windowHours * 3_600_000;
}

/**
 * Product-binding policy for FINANCE orders (pure). The claim must connect
 * the offer's product to the order content:
 *   - catalog offer → the order must contain the offer's SKU;
 *   - plan offer → the legacy plan checkout is not wired to finance orders
 *     yet → never claimable on this order type (documented limitation);
 *   - domain / none offers → not claimable on finance orders
 *     (domain offers bind to domain orders, see offerMatchesDomainAction).
 */
export function offerMatchesFinanceItems(
  offer: { productKind: string; productSku: string | null },
  itemSkus: string[]
): boolean {
  if (offer.productKind === "catalog") {
    return offer.productSku !== null && itemSkus.includes(offer.productSku);
  }
  return false;
}

/**
 * Product-binding policy for DOMAIN orders (pure): a domain offer binds by
 * action hint (productRef "REGISTER" / "RENEW"); an offer without a ref
 * matches any domain order. Non-domain offers never claim domain orders.
 */
export function offerMatchesDomainAction(
  offer: { productKind: string; productRef: string | null },
  action: string
): boolean {
  if (offer.productKind !== "domain") return false;
  if (!offer.productRef) return true;
  return offer.productRef.toUpperCase() === action.toUpperCase();
}

/** Client-facing `growth` query-parameter shape guard (pure). */
export function isPlausibleEventId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(value);
}

// ─── claim (order creation) ──────────────────────────────────────────────────

export type AttributionClaimRejection =
  | "event_not_found" // unknown id, foreign customer, or not a SERVED row
  | "event_expired" // outside the claim window
  | "event_consumed" // already attributed (or claimed by another order)
  | "product_mismatch" // offer product does not bind to this order content
  | "order_bound" // order already carries an ATTRIBUTED/REVERTED claim
  | "order_type_unknown";

export type ClaimAttributionResult =
  | { applied: true; attributionId: string; offerId: string; campaignId: string | null; placement: string }
  | { applied: false; reason: AttributionClaimRejection };

/**
 * Claim a SERVED event for an order (called from Finance/Domain order
 * creation, INSIDE the creating transaction). Never throws for policy
 * rejections — attribution problems must never fail a purchase. Real
 * infrastructure errors still propagate (tx aborts, order retried).
 */
export async function claimAttribution(
  input: {
    userId: string;
    eventId: string;
    orderType: AttributionOrderType;
    orderId: string;
    /** finance orders: item SKUs (product binding). */
    itemSkus?: string[];
    /** domain orders: REGISTER | RENEW | … (product binding). */
    domainAction?: string;
  },
  client: DbLike = db
): Promise<ClaimAttributionResult> {
  if (!(ATTRIBUTION_ORDER_TYPES as readonly string[]).includes(input.orderType)) {
    return { applied: false, reason: "order_type_unknown" };
  }

  // 1. Ownership + existence at the QUERY level: the SERVED row must exist,
  //    belong to THIS customer, and be a SERVED row. Foreign/forged event ids
  //    are indistinguishable from unknown ones (no probing surface).
  const served = await client.growthEvent.findFirst({
    where: { id: input.eventId, type: "SERVED", customerId: input.userId },
    select: {
      id: true, offerId: true, campaignId: true, placement: true, createdAt: true,
      offer: { select: { productKind: true, productSku: true, productRef: true, status: true } },
    },
  });
  if (!served) return { applied: false, reason: "event_not_found" };

  // 2. Claim window (admin-configurable; checked at CLAIM time — a claimed
  //    attribution stays valid through settlement even if payment happens
  //    after the window closes; see docs/GROWTH-FINANCE-INTEGRATION.md).
  const setting = await client.setting.findUnique({
    where: { id: "system" },
    select: { growthAttributionWindowHours: true },
  });
  const windowHours = resolveAttributionWindowHours(setting?.growthAttributionWindowHours);
  if (!eventWithinClaimWindow(served.createdAt, new Date(), windowHours)) {
    return { applied: false, reason: "event_expired" };
  }

  // 3. Product binding — the order content must match the offer's product.
  const match =
    input.orderType === "finance_order"
      ? offerMatchesFinanceItems(served.offer, input.itemSkus ?? [])
      : offerMatchesDomainAction(served.offer, input.domainAction ?? "");
  if (!match) return { applied: false, reason: "product_mismatch" };

  // 4. Event reuse guard — one conversion per SERVED event ever.
  const existingByEvent = await client.growthAttribution.findUnique({
    where: { servedEventId: served.id },
    select: { id: true, orderType: true, orderId: true, status: true },
  });
  if (existingByEvent) {
    if (
      existingByEvent.orderType === input.orderType &&
      existingByEvent.orderId === input.orderId
    ) {
      // Same order retried its creation — idempotent success.
      return {
        applied: true,
        attributionId: existingByEvent.id,
        offerId: served.offerId,
        campaignId: served.campaignId,
        placement: served.placement,
      };
    }
    return { applied: false, reason: "event_consumed" };
  }

  // 5. Last click wins — an earlier PENDING claim on THIS order (different
  //    event) is replaced. Finalized orders cannot be re-claimed.
  const existingByOrder = await client.growthAttribution.findUnique({
    where: { orderType_orderId: { orderType: input.orderType, orderId: input.orderId } },
    select: { id: true, status: true },
  });
  if (existingByOrder) {
    if (existingByOrder.status !== "PENDING") {
      return { applied: false, reason: "order_bound" };
    }
    await client.growthAttribution.delete({ where: { id: existingByOrder.id } });
  }

  // 6. Create the claim. Unique constraints absorb the two possible races:
  //    a concurrent claim of the same event, or of the same order.
  try {
    const row = await client.growthAttribution.create({
      data: {
        customerId: input.userId,
        servedEventId: served.id,
        offerId: served.offerId,
        campaignId: served.campaignId,
        placement: served.placement,
        orderType: input.orderType,
        orderId: input.orderId,
        status: "PENDING",
      },
      select: { id: true },
    });
    return {
      applied: true,
      attributionId: row.id,
      offerId: served.offerId,
      campaignId: served.campaignId,
      placement: served.placement,
    };
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return { applied: false, reason: "event_consumed" };
    }
    throw e;
  }
}

// ─── finalize (settlement) ───────────────────────────────────────────────────

export type FinalizeResult =
  | { finalized: true; duplicate: boolean }
  | { finalized: false; reason: "no_claim" | "reverted" | "invalid_order_type" };

/**
 * Finalize a PENDING claim into a CONVERTED funnel event — called from the
 * Finance settlement path (order fully paid) or the Domain payment-confirmed
 * path. Idempotent: parallel settlements / replays hit the
 * @@unique([servedEventId, type]) conversion constraint or the already-
 * ATTRIBUTED short-circuit, and degrade to `duplicate: true`.
 */
export async function finalizeAttribution(
  input: {
    orderType: AttributionOrderType;
    orderId: string;
    /** Settled order total (analytics copy; Finance snapshot is the truth). */
    valueMinor?: bigint | null;
    currency?: string | null;
  }
): Promise<FinalizeResult> {
  if (!(ATTRIBUTION_ORDER_TYPES as readonly string[]).includes(input.orderType)) {
    return { finalized: false, reason: "invalid_order_type" };
  }
  const row = await db.growthAttribution.findUnique({
    where: { orderType_orderId: { orderType: input.orderType, orderId: input.orderId } },
    select: {
      id: true, customerId: true, offerId: true, servedEventId: true,
      campaignId: true, placement: true,
      status: true, valueMinor: true, currency: true,
    },
  });
  if (!row) return { finalized: false, reason: "no_claim" };
  if (row.status === "ATTRIBUTED") return { finalized: true, duplicate: true };
  if (row.status === "REVERTED") return { finalized: false, reason: "reverted" };

  try {
    await db.$transaction(async (tx) => {
      // Funnel event — attribution context (placement/session/segments/
      // campaign) is copied from the SERVED row itself so analytics buckets
      // stay exactly consistent with the serve that produced the click.
      const served = await tx.growthEvent.findUnique({
        where: { id: row.servedEventId },
        select: { campaignId: true, placement: true, segments: true },
      });
      await tx.growthEvent.create({
        data: {
          type: "CONVERTED",
          customerId: row.customerId,
          offerId: row.offerId,
          campaignId: served?.campaignId ?? row.campaignId,
          placement: served?.placement ?? row.placement,
          servedEventId: row.servedEventId,
          segments: served?.segments ?? [],
          relatedOrderId: input.orderId,
          conversionValueMinor: input.valueMinor ?? null,
          currency: input.currency ?? null,
        },
      }).catch((e: unknown) => {
        // Lost a race with a concurrent finalize — the unique index already
        // did the job; the attribution flip below still completes.
        if ((e as { code?: string }).code !== "P2002") throw e;
      });
      await tx.growthOfferState.upsert({
        where: { customerId_offerId: { customerId: row.customerId, offerId: row.offerId } },
        create: { customerId: row.customerId, offerId: row.offerId, conversions: 1 },
        update: { conversions: { increment: 1 } },
      });
      await tx.growthAttribution.update({
        where: { id: row.id },
        data: {
          status: "ATTRIBUTED",
          attributedAt: new Date(),
          ...(input.valueMinor != null ? { valueMinor: input.valueMinor } : {}),
          ...(input.currency != null ? { currency: input.currency } : {}),
        },
      });
    });
    return { finalized: true, duplicate: false };
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      // Concurrent finalize wrote the conversion first — flip the status and
      // report the duplicate.
      await db.growthAttribution.updateMany({
        where: { id: row.id, status: "PENDING" },
        data: { status: "ATTRIBUTED", attributedAt: new Date() },
      });
      return { finalized: true, duplicate: true };
    }
    throw e;
  }
}

// ─── revert (refund) / release (cancel) ──────────────────────────────────────

/**
 * Revert a finalized conversion after a FULL refund (Finance calls this when
 * the order reaches REFUNDED). The funnel row stays for history with
 * `detailReason = "reverted:<reason>"` — analytics exclude reverted rows.
 * Partial refunds do NOT revert (net revenue reads Finance's refundedMinor).
 */
export async function revertAttributionForOrder(
  input: { orderType: AttributionOrderType; orderId: string; reason: string }
): Promise<{ reverted: boolean }> {
  const row = await db.growthAttribution.findUnique({
    where: { orderType_orderId: { orderType: input.orderType, orderId: input.orderId } },
    select: { id: true, servedEventId: true, status: true },
  });
  if (!row || row.status !== "ATTRIBUTED") return { reverted: false };
  await db.$transaction([
    db.growthAttribution.update({
      where: { id: row.id },
      data: { status: "REVERTED", revertedAt: new Date(), detailReason: input.reason.slice(0, 120) },
    }),
    db.growthEvent.updateMany({
      where: { servedEventId: row.servedEventId, type: "CONVERTED" },
      data: { detailReason: `reverted:${input.reason.slice(0, 100)}` },
    }),
  ]);
  return { reverted: true };
}

/**
 * Release a PENDING claim (order cancelled / checkout abandoned). The claim
 * row is DELETED so the event stays claimable by a new order within the
 * window — cancel must not consume the click.
 */
export async function releasePendingClaim(
  input: { orderType: AttributionOrderType; orderId: string }
): Promise<{ released: boolean }> {
  if (!(ATTRIBUTION_ORDER_TYPES as readonly string[]).includes(input.orderType)) {
    return { released: false };
  }
  const row = await db.growthAttribution.findUnique({
    where: { orderType_orderId: { orderType: input.orderType, orderId: input.orderId } },
    select: { id: true, status: true },
  });
  if (!row || row.status !== "PENDING") return { released: false };
  await db.growthAttribution.delete({ where: { id: row.id } });
  return { released: true };
}

// ─── recovery sweeper (requirement: conversion must be re-registerable) ──────

export type ReclaimOutcome = {
  scanned: number;
  finalized: number;
  duplicates: number;
  released: number;
  errors: number;
};

const FINANCE_PAID_STATUSES = ["PAID", "COMPLETED", "PROCESSING"] as const;
const DOMAIN_PAID_STATUSES = ["PAID", "QUEUED", "SUBMITTED", "PENDING_UNKNOWN", "COMPLETED"] as const;

/**
 * Recovery pass for failed finalize calls (settlement committed but the
 * growth write failed, e.g. deploy hiccup): PENDING claims whose order is
 * fully paid are finalized (idempotent); PENDING claims of cancelled finance
 * orders are released. Exposed via `POST /api/admin/growth/attributions/
 * reclaim` and safe to run on a schedule — every step is idempotent.
 */
export async function reclaimStaleAttributions(scope = 200): Promise<ReclaimOutcome> {
  const outcome: ReclaimOutcome = { scanned: 0, finalized: 0, duplicates: 0, released: 0, errors: 0 };
  const pending = await db.growthAttribution.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    take: Math.min(Math.max(scope, 1), 500),
    select: { orderType: true, orderId: true },
  });
  outcome.scanned = pending.length;

  for (const claim of pending) {
    try {
      if (claim.orderType === "finance_order") {
        const order = await db.order.findUnique({
          where: { id: claim.orderId },
          select: { totalMinor: true, paidMinor: true, currency: true, status: true },
        });
        if (!order) continue;
        if (order.status === "CANCELLED") {
          const rel = await releasePendingClaim({ orderType: "finance_order", orderId: claim.orderId });
          if (rel.released) outcome.released += 1;
          continue;
        }
        if (order.paidMinor >= order.totalMinor && FINANCE_PAID_STATUSES.includes(order.status as never)) {
          const res = await finalizeAttribution({
            orderType: "finance_order",
            orderId: claim.orderId,
            valueMinor: order.totalMinor,
            currency: order.currency,
          });
          if (res.finalized) res.duplicate ? (outcome.duplicates += 1) : (outcome.finalized += 1);
        }
      } else if (claim.orderType === "domain_order") {
        const order = await db.domainOrder.findUnique({
          where: { id: claim.orderId },
          select: { salePriceUsdCents: true, currency: true, status: true },
        });
        if (!order) continue;
        if (order.status === "CANCELLED") {
          const rel = await releasePendingClaim({ orderType: "domain_order", orderId: claim.orderId });
          if (rel.released) outcome.released += 1;
          continue;
        }
        if (DOMAIN_PAID_STATUSES.includes(order.status as never)) {
          const res = await finalizeAttribution({
            orderType: "domain_order",
            orderId: claim.orderId,
            valueMinor: BigInt(order.salePriceUsdCents),
            currency: order.currency,
          });
          if (res.finalized) res.duplicate ? (outcome.duplicates += 1) : (outcome.finalized += 1);
        }
      }
    } catch (e) {
      outcome.errors += 1;
      console.warn(`[growth] attribution reclaim failed for ${claim.orderType}:${claim.orderId}:`, e instanceof Error ? e.message : e);
    }
  }
  return outcome;
}

// ─── fail-safe wrappers (finance/domain call these) ──────────────────────────
//
// Money paths must NEVER break because of analytics: every hook catches
// everything, logs a compact warning, and leaves recoverable state behind
// (PENDING claims are swept by reclaimStaleAttributions).

export function safeClaimAttribution(
  input: Parameters<typeof claimAttribution>[0],
  client: DbLike = db
): Promise<ClaimAttributionResult> {
  return claimAttribution(input, client).catch((e) => {
    console.warn(`[growth] attribution claim failed (order ${input.orderType}:${input.orderId}):`, e instanceof Error ? e.message : e);
    return { applied: false, reason: "event_not_found" as const } satisfies ClaimAttributionResult;
  });
}

export async function safeFinalizeGrowthAttribution(
  input: Parameters<typeof finalizeAttribution>[0]
): Promise<FinalizeResult | { finalized: false; reason: "error" }> {
  try {
    return await finalizeAttribution(input);
  } catch (e) {
    console.warn(`[growth] attribution finalize failed (order ${input.orderType}:${input.orderId}):`, e instanceof Error ? e.message : e);
    return { finalized: false, reason: "error" };
  }
}

export async function safeRevertGrowthAttributionIfFullyRefunded(
  input: { orderType: AttributionOrderType; orderId: string; refundedMinor: bigint; paidMinor: bigint }
): Promise<{ reverted: boolean }> {
  try {
    if (input.paidMinor <= 0n || input.refundedMinor < input.paidMinor) return { reverted: false };
    return await revertAttributionForOrder({ orderType: input.orderType, orderId: input.orderId, reason: "full_refund" });
  } catch (e) {
    console.warn(`[growth] attribution revert failed (order ${input.orderType}:${input.orderId}):`, e instanceof Error ? e.message : e);
    return { reverted: false };
  }
}

export async function safeReleaseGrowthClaim(
  input: { orderType: AttributionOrderType; orderId: string }
): Promise<{ released: boolean }> {
  try {
    return await releasePendingClaim(input);
  } catch (e) {
    console.warn(`[growth] attribution release failed (order ${input.orderType}:${input.orderId}):`, e instanceof Error ? e.message : e);
    return { released: false };
  }
}
