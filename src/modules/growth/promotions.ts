// Promotion / discount engine (0.18.0).
//
// Responsibility contract (docs/GROWTH-FINANCE-INTEGRATION.md):
//   - Growth owns WHO/WHEN/WHAT: promotion config, code lookup, eligibility
//     (window / product scope / customer scope / usage caps), and the
//     redemption ledger (GrowthPromotionRedemption).
//   - Finance owns HOW MUCH: the per-line money allocation lives in
//     finance/pricing.ts and the order/invoice snapshots are Finance's
//     financial truth. Nothing here ever touches Wallet or Ledger.
//
// Security model:
//   - The client sends ONLY a code string — never amounts. All checks and all
//     math run server-side (Finance snapshots the applied discount).
//   - One discount per order (combinable=false enforced in code — combination
//     engine is a documented future phase, never silently allowed).
//   - Caps hold under concurrency: the redemption row is written INSIDE the
//     order-create transaction under a per-promotion advisory lock, and the
//     (promotionId, orderType, orderId) unique index makes retries idempotent.
//   - Cancelled orders VOID their redemption rows → caps are freed, so a
//     cancelled order cannot permanently burn a limited code.

import { db } from "@/lib/db";
import { matchesSegment } from "./segments";
import type { RuleNode, GrowthContext } from "./types";
import type { GrowthCustomerProfile } from "./types";

type Tx = import("@/generated/prisma/client").Prisma.TransactionClient;

// ─── shapes (pure) ───────────────────────────────────────────────────────────

export const PROMO_STATUSES = ["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"] as const;
export const PROMO_DISCOUNT_TYPES = ["percent", "fixed"] as const;
export const PROMO_APPLIES_TO = ["all", "products", "category"] as const;
export const PROMO_CUSTOMER_SCOPES = ["all", "customers", "segment"] as const;
export const PROMO_CODE_MODES = ["public", "single"] as const;

/** Max discount = 100% (percentBps ≤ 10000); fixed amounts are BigInt-safe. */
export const PROMO_MAX_PERCENT_BPS = 10_000;
export const PROMO_CODE_MAX_LEN = 40;

const PROMO_SLUG_RE = /^[a-z0-9][a-z0-9._-]{1,63}$/;
const PROMO_CODE_RE = /^[A-Z0-9][A-Z0-9._-]{1,39}$/;

export type FieldErrors = Record<string, string>;

/** Normalize a client-supplied code: trim, uppercase, inner spaces collapse. */
export function normalizePromoCode(raw: string): string {
  return raw.trim().replace(/\s+/g, "").toUpperCase();
}

function intOrNull(v: unknown): number | null | undefined {
  if (v === undefined) return undefined;
  if (v === null) return null; // explicit null = clear the field (valid for nullable ints)
  const n = Number(v);
  if (!Number.isFinite(n) || !Number.isInteger(n)) return undefined; // wrong type
  return n;
}

function minorOrNull(v: unknown): bigint | null | undefined {
  if (v === undefined) return undefined;
  if (v === null) return null; // explicit null = clear the field
  if (typeof v === "string" && v.trim() !== "" && /^-?\d+$/.test(v.trim())) return BigInt(v.trim());
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return undefined; // wrong/negative type
  return BigInt(Math.trunc(n));
}

function dateOrNull(v: unknown): Date | null | undefined {
  if (v === undefined) return undefined;
  if (v === null || v === "") return null; // explicit null/empty = clear the window
  if (typeof v !== "string" && !(v instanceof Date)) return undefined;
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

function trimmedStr(v: unknown, max: number): string | null | undefined {
  if (v === undefined) return undefined;
  if (v === null) return null;
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (t === "") return null;
  return t.slice(0, max);
}

function slugArray(v: unknown): string[] | undefined | null {
  if (v === undefined) return undefined;
  if (v === null) return null;
  if (!Array.isArray(v) || !v.every((s) => typeof s === "string" && s.trim() !== "")) return null;
  return (v as string[]).map((s) => s.trim().slice(0, 80));
}

export type PromotionSpecInput = Record<string, unknown>;

/**
 * Validate admin promotion input. Fixed-amount promotions REQUIRE a currency
 * so Finance can refuse cross-currency misuse; percent promotions ignore it.
 */
export function validatePromotionInput(
  raw: PromotionSpecInput,
  opts: { partial?: boolean } = {}
): { ok: true; value: Record<string, unknown> } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const value: Record<string, unknown> = {};
  const partial = opts.partial === true;
  const has = (k: string) => !partial || raw[k] !== undefined;

  if (has("slug")) {
    if (typeof raw.slug !== "string" || !PROMO_SLUG_RE.test(raw.slug)) errors.slug = "lowercase slug (3-64 chars)";
    else value.slug = raw.slug;
  } else if (!partial) errors.slug = "required";

  const nameEn = trimmedStr(raw.nameEn, 160);
  const nameFa = trimmedStr(raw.nameFa, 160);
  if (partial) {
    if (raw.nameEn !== undefined) {
      if (!nameEn) errors.nameEn = "must be a non-empty string"; else value.nameEn = nameEn;
    }
    if (raw.nameFa !== undefined) {
      if (!nameFa) errors.nameFa = "must be a non-empty string"; else value.nameFa = nameFa;
    }
  } else {
    if (!nameEn) errors.nameEn = "required";
    if (!nameFa) errors.nameFa = "required";
    if (nameEn) value.nameEn = nameEn;
    if (nameFa) value.nameFa = nameFa;
  }

  if (raw.status !== undefined) {
    if (typeof raw.status !== "string" || !(PROMO_STATUSES as readonly string[]).includes(raw.status)) {
      errors.status = "must be one of " + PROMO_STATUSES.join("|");
    } else value.status = raw.status;
  }

  // Discount spec — exactly one of percent/amount.
  const type = raw.discountType;
  if (type !== undefined) {
    if (typeof type !== "string" || !(PROMO_DISCOUNT_TYPES as readonly string[]).includes(type)) {
      errors.discountType = "must be one of " + PROMO_DISCOUNT_TYPES.join("|");
    } else value.discountType = type;
  } else if (!partial) errors.discountType = "required";

  if (raw.percentBps !== undefined) {
    const bps = intOrNull(raw.percentBps);
    if (bps === undefined || (bps !== null && (bps < 0 || bps > PROMO_MAX_PERCENT_BPS))) {
      errors.percentBps = `integer between 0 and ${PROMO_MAX_PERCENT_BPS} basis points, or null`;
    } else value.percentBps = bps;
  }
  if (raw.amountMinor !== undefined) {
    const amount = minorOrNull(raw.amountMinor);
    if (amount === undefined || (amount !== null && amount <= 0n)) errors.amountMinor = "positive integer minor amount, or null";
    else value.amountMinor = amount;
  }
  const effectiveType = (value.discountType as string | undefined) ?? type;
  const effBps = value.percentBps !== undefined ? value.percentBps : raw.percentBps;
  if (effectiveType === "percent" && (effBps === undefined || effBps === null) && !partial) {
    errors.percentBps = "required for discountType=percent";
  }
  const effAmount = value.amountMinor !== undefined ? value.amountMinor : raw.amountMinor;
  if (effectiveType === "fixed" && (effAmount === undefined || effAmount === null) && !partial) {
    errors.amountMinor = "required for discountType=fixed";
  }

  const currency = trimmedStr(raw.currency, 8);
  if (raw.currency !== undefined) value.currency = currency?.toUpperCase() ?? null;
  const effCurrency = value.currency !== undefined ? value.currency : raw.currency;
  if (effectiveType === "fixed" && !effCurrency && !partial) {
    errors.currency = "required for discountType=fixed";
  }

  if (raw.minOrderSubtotalMinor !== undefined) {
    const minSubtotal = minorOrNull(raw.minOrderSubtotalMinor);
    if (minSubtotal === undefined || (minSubtotal !== null && minSubtotal < 0n)) errors.minOrderSubtotalMinor = "non-negative integer minor amount, or null";
    else value.minOrderSubtotalMinor = minSubtotal;
  }

  if (raw.appliesTo !== undefined) {
    if (typeof raw.appliesTo !== "string" || !(PROMO_APPLIES_TO as readonly string[]).includes(raw.appliesTo)) {
      errors.appliesTo = "must be one of " + PROMO_APPLIES_TO.join("|");
    } else value.appliesTo = raw.appliesTo;
  }
  const skus = slugArray(raw.productSkus);
  if (raw.productSkus !== undefined) {
    if (skus === null) errors.productSkus = "array of catalog SKUs";
    else value.productSkus = skus;
  }
  if (raw.category !== undefined) {
    const c = trimmedStr(raw.category, 80);
    if (c === null && raw.category !== null) errors.category = "must be a non-empty string or null";
    else value.category = c;
  }
  const effApplies = (value.appliesTo as string | undefined) ?? raw.appliesTo;
  const effSkus = (value.productSkus as string[] | undefined) ?? (raw.productSkus as string[] | undefined);
  const effCategory = (value.category as string | undefined) ?? raw.category;
  if (effApplies === "products" && !partial && (!Array.isArray(effSkus) || effSkus.length === 0)) {
    errors.productSkus = "required when appliesTo=products";
  }
  if (effApplies === "category" && !partial && !effCategory) {
    errors.category = "required when appliesTo=category";
  }

  if (raw.customerScope !== undefined) {
    if (typeof raw.customerScope !== "string" || !(PROMO_CUSTOMER_SCOPES as readonly string[]).includes(raw.customerScope)) {
      errors.customerScope = "must be one of " + PROMO_CUSTOMER_SCOPES.join("|");
    } else value.customerScope = raw.customerScope;
  }
  const userIds = slugArray(raw.customerUserIds);
  if (raw.customerUserIds !== undefined) {
    if (userIds === null) errors.customerUserIds = "array of user ids";
    else value.customerUserIds = userIds;
  }
  if (raw.segmentSlug !== undefined) {
    const s = trimmedStr(raw.segmentSlug, 64);
    if (s === null && raw.segmentSlug !== null) errors.segmentSlug = "must be a non-empty string or null";
    else value.segmentSlug = s;
  }
  const effScope = (value.customerScope as string | undefined) ?? raw.customerScope;
  const effSeg = (value.segmentSlug as string | undefined) ?? raw.segmentSlug;
  if (effScope === "segment" && !partial && !effSeg) {
    errors.segmentSlug = "required when customerScope=segment";
  }

  const startsAt = dateOrNull(raw.startsAt);
  const endsAt = dateOrNull(raw.endsAt);
  if (raw.startsAt !== undefined) {
    if (startsAt === undefined) errors.startsAt = "invalid date"; else value.startsAt = startsAt;
  }
  if (raw.endsAt !== undefined) {
    if (endsAt === undefined) errors.endsAt = "invalid date"; else value.endsAt = endsAt;
  }
  const s = (value.startsAt as Date | null | undefined) ?? undefined;
  const e = (value.endsAt as Date | null | undefined) ?? undefined;
  if (s && e && e.getTime() <= s.getTime()) errors.endsAt = "endsAt must be after startsAt";

  if (raw.maxRedemptions !== undefined) {
    const maxTotal = intOrNull(raw.maxRedemptions);
    if (maxTotal === undefined || (maxTotal !== null && maxTotal < 0)) errors.maxRedemptions = "non-negative integer, or null";
    else value.maxRedemptions = maxTotal;
  }
  if (raw.maxRedemptionsPerCustomer !== undefined) {
    const maxPer = intOrNull(raw.maxRedemptionsPerCustomer);
    if (maxPer === undefined || (maxPer !== null && maxPer < 0)) errors.maxRedemptionsPerCustomer = "non-negative integer, or null";
    else value.maxRedemptionsPerCustomer = maxPer;
  }

  if (raw.codeMode !== undefined) {
    if (typeof raw.codeMode !== "string" || !(PROMO_CODE_MODES as readonly string[]).includes(raw.codeMode)) {
      errors.codeMode = "must be one of " + PROMO_CODE_MODES.join("|");
    } else value.codeMode = raw.codeMode;
  }
  if (raw.code !== undefined) {
    if (raw.code === null) value.code = null;
    else {
      if (typeof raw.code !== "string") errors.code = "must be a string";
      else {
        const normalized = normalizePromoCode(raw.code);
        if (normalized.length < 2 || normalized.length > PROMO_CODE_MAX_LEN || !PROMO_CODE_RE.test(normalized)) {
          errors.code = "2-40 chars: letters, digits, dot, dash, underscore (stored uppercase)";
        } else value.code = normalized;
      }
    }
  }
  const effCodeMode = (value.codeMode as string | undefined) ?? raw.codeMode;
  const effCode = (value.code as string | undefined) ?? raw.code;
  if (effCodeMode === "single" && !partial && !effCode) {
    errors.code = "required when codeMode=single";
  }
  if (raw.combinable !== undefined) {
    if (raw.combinable === true) errors.combinable = "discount combination is not available yet (one discount per order)";
    else if (raw.combinable !== false) errors.combinable = "must be false";
    else value.combinable = false;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value };
}

// ─── pure quote decision (unit-tested, no DB) ────────────────────────────────

export type PromotionQuoteRow = {
  id: string;
  slug: string;
  status: string;
  discountType: string;
  percentBps: number | null;
  amountMinor: bigint | null;
  currency: string | null;
  minOrderSubtotalMinor: bigint | null;
  appliesTo: string;
  productSkus: string[];
  category: string | null;
  customerScope: string;
  customerUserIds: string[];
  segmentSlug: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  maxRedemptions: number | null;
  maxRedemptionsPerCustomer: number | null;
  codeMode: string;
  code: string | null;
};

export type PromoQuoteInput = {
  now: Date;
  userId: string;
  currency: string;
  subtotalMinor: bigint;
  items: Array<{ sku: string; category?: string | null }>;
  /** live usage counters (APPLIED redemptions) */
  counts: { total: number; forCustomer: number };
  /** profile needed ONLY when the promotion scopes to a segment. */
  profile?: GrowthCustomerProfile | null;
  segment?: { slug: string; definition: RuleNode } | null;
};

export type PromoQuoteRejection =
  | "not_active"
  | "window"
  | "currency"
  | "min_subtotal"
  | "product_scope"
  | "customer_scope"
  | "cap_total"
  | "cap_customer"
  | "code_not_for_customer"
  | "segment_unresolvable";

export type PromoQuoteResult =
  | {
      ok: true;
      promotionId: string;
      slug: string;
      /** Skus the discount may be allocated across; null = every line. */
      eligibleSkus: string[] | null;
      discountType: "percent" | "fixed";
      percentBps: number | null;
      amountMinor: bigint | null;
    }
  | { ok: false; reason: PromoQuoteRejection };

/**
 * Pure eligibility decision for ONE promotion against an order draft.
 * Money allocation is deliberately NOT here — Finance owns it.
 */
export function quotePromotion(promo: PromotionQuoteRow, input: PromoQuoteInput): PromoQuoteResult {
  if (promo.status !== "ACTIVE") return { ok: false, reason: "not_active" };

  if (promo.startsAt && promo.startsAt.getTime() > input.now.getTime()) return { ok: false, reason: "window" };
  if (promo.endsAt && promo.endsAt.getTime() <= input.now.getTime()) return { ok: false, reason: "window" };

  if (promo.codeMode === "single" && !promo.customerUserIds.includes(input.userId)) {
    return { ok: false, reason: "code_not_for_customer" };
  }

  if (promo.customerScope === "customers" && !promo.customerUserIds.includes(input.userId)) {
    return { ok: false, reason: "customer_scope" };
  }
  if (promo.customerScope === "segment") {
    if (!input.profile || !input.segment || input.segment.slug !== promo.segmentSlug) {
      return { ok: false, reason: "segment_unresolvable" };
    }
    const ok = matchesSegment(input.segment.definition as RuleNode, input.profile, {
      placement: "checkout",
    } as GrowthContext);
    if (!ok) return { ok: false, reason: "customer_scope" };
  }

  if (promo.currency && promo.currency.toUpperCase() !== input.currency.toUpperCase()) {
    return { ok: false, reason: "currency" };
  }

  if (promo.minOrderSubtotalMinor != null && input.subtotalMinor < promo.minOrderSubtotalMinor) {
    return { ok: false, reason: "min_subtotal" };
  }

  let eligibleSkus: string[] | null = null;
  if (promo.appliesTo === "products") {
    eligibleSkus = promo.productSkus;
    if (!input.items.some((i) => promo.productSkus.includes(i.sku))) return { ok: false, reason: "product_scope" };
  } else if (promo.appliesTo === "category") {
    const wanted = (promo.category ?? "").toLowerCase();
    eligibleSkus = input.items.filter((i) => (i.category ?? "").toLowerCase() === wanted).map((i) => i.sku);
    if (eligibleSkus.length === 0) return { ok: false, reason: "product_scope" };
  }

  if (promo.maxRedemptions != null && input.counts.total >= promo.maxRedemptions) {
    return { ok: false, reason: "cap_total" };
  }
  if (promo.maxRedemptionsPerCustomer != null && input.counts.forCustomer >= promo.maxRedemptionsPerCustomer) {
    return { ok: false, reason: "cap_customer" };
  }

  return {
    ok: true,
    promotionId: promo.id,
    slug: promo.slug,
    eligibleSkus,
    discountType: promo.discountType as "percent" | "fixed",
    percentBps: promo.percentBps,
    amountMinor: promo.amountMinor,
  };
}

// ─── DB orchestration ────────────────────────────────────────────────────────

export type PromotionResolution =
  | PromoQuoteResult
  | { ok: false; reason: "code_not_found" };

type PromotionDbRow = PromotionQuoteRow & { offerId: string | null };

/**
 * Resolve a discount CODE for an order draft (called from Finance order
 * creation, BEFORE the transaction — the final cap check re-runs inside
 * claimPromotionRedemption under the advisory lock).
 */
export async function resolvePromotionForOrder(input: {
  code: string;
  userId: string;
  currency: string;
  subtotalMinor: bigint;
  items: Array<{ sku: string; category?: string | null }>;
}): Promise<PromotionResolution> {
  const code = normalizePromoCode(input.code);
  if (!code) return { ok: false, reason: "code_not_found" };
  const promo = (await db.growthPromotion.findFirst({
    where: { code, status: { in: ["ACTIVE"] } },
  })) as PromotionDbRow | null;
  // Unknown, inactive and misused codes all return the SAME rejection — no
  // oracle for probing which codes exist.
  if (!promo) return { ok: false, reason: "code_not_found" };

  const counts = await redemptionCounts(promo.id, input.userId, db);
  const quoteInput: PromoQuoteInput = { ...input, now: new Date(), counts };
  if (promo.customerScope === "segment" && promo.segmentSlug) {
    const [segmentRow, profile] = await Promise.all([
      db.growthSegment.findUnique({ where: { slug: promo.segmentSlug }, select: { slug: true, definitionJson: true, active: true } }),
      buildProfileSafe(input.userId),
    ]);
    if (!segmentRow || !segmentRow.active || !profile) return { ok: false, reason: "segment_unresolvable" };
    quoteInput.segment = { slug: segmentRow.slug, definition: segmentRow.definitionJson as RuleNode };
    quoteInput.profile = profile;
  }
  return quotePromotion(promo, quoteInput);
}

async function buildProfileSafe(userId: string): Promise<GrowthCustomerProfile | null> {
  try {
    const { buildCustomerProfile } = await import("./profile");
    return await buildCustomerProfile(userId);
  } catch {
    return null;
  }
}

type RedemptionClient = Pick<Tx, "growthPromotionRedemption">;

/** APPLIED redemption counts (global + per customer) for the caps. */
export async function redemptionCounts(
  promotionId: string,
  userId: string,
  client: RedemptionClient
): Promise<{ total: number; forCustomer: number }> {
  const [total, forCustomer] = await Promise.all([
    client.growthPromotionRedemption.count({ where: { promotionId, status: "APPLIED" } }),
    client.growthPromotionRedemption.count({ where: { promotionId, userId, status: "APPLIED" } }),
  ]);
  return { total, forCustomer };
}

/**
 * In-transaction cap re-check (pure): the promotion was fully quoted BEFORE
 * the order transaction opened; only window expiry and the usage caps can
 * change concurrently, so only those are re-verified under the advisory lock.
 */
export function promoCapsStillOk(
  promo: Pick<PromotionQuoteRow, "status" | "startsAt" | "endsAt" | "maxRedemptions" | "maxRedemptionsPerCustomer">,
  now: Date,
  counts: { total: number; forCustomer: number }
): boolean {
  if (promo.status !== "ACTIVE") return false;
  if (promo.startsAt && promo.startsAt.getTime() > now.getTime()) return false;
  if (promo.endsAt && promo.endsAt.getTime() <= now.getTime()) return false;
  if (promo.maxRedemptions != null && counts.total >= promo.maxRedemptions) return false;
  if (promo.maxRedemptionsPerCustomer != null && counts.forCustomer >= promo.maxRedemptionsPerCustomer) return false;
  return true;
}

export type RedemptionClaimResult =
  | { claimed: true; redemptionId: string }
  | { claimed: false; reason: PromoQuoteRejection | "order_bound" };

/**
 * Write the redemption row INSIDE the order-create transaction. The caller
 * takes `pg_advisory_xact_lock(hashtext('growth:promo:<id>'))` FIRST so the
 * cap re-check + insert are atomic per promotion (parallel orders cannot
 * both slip past the cap). P2002 = same order retried → idempotent success.
 */
export async function claimPromotionRedemption(
  input: {
    tx: Tx;
    promotionId: string;
    userId: string;
    orderType: "finance_order" | "domain_order";
    orderId: string;
    discountMinor: bigint;
    currency: string;
  }
): Promise<RedemptionClaimResult> {
  const counts = await redemptionCounts(input.promotionId, input.userId, input.tx);
  const promo = await input.tx.growthPromotion.findUnique({
    where: { id: input.promotionId },
    select: { status: true, startsAt: true, endsAt: true, maxRedemptions: true, maxRedemptionsPerCustomer: true },
  });
  if (!promo || !promoCapsStillOk(promo, new Date(), counts)) {
    return { claimed: false, reason: "cap_total" };
  }
  try {
    const row = await input.tx.growthPromotionRedemption.create({
      data: {
        promotionId: input.promotionId,
        userId: input.userId,
        orderType: input.orderType,
        orderId: input.orderId,
        discountMinor: input.discountMinor,
        currency: input.currency,
        status: "APPLIED",
      },
      select: { id: true },
    });
    return { claimed: true, redemptionId: row.id };
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return { claimed: false, reason: "order_bound" };
    }
    throw e;
  }
}

/** Cancelled orders void their redemptions — caps are freed (fair use). */
export async function voidPromotionRedemptionsForOrder(input: {
  orderType: "finance_order" | "domain_order";
  orderId: string;
}): Promise<number> {
  const res = await db.growthPromotionRedemption.updateMany({
    where: { orderType: input.orderType, orderId: input.orderId, status: "APPLIED" },
    data: { status: "VOIDED" },
  });
  return res.count;
}

export async function safeVoidPromotionRedemptionsForOrder(input: {
  orderType: "finance_order" | "domain_order";
  orderId: string;
}): Promise<number> {
  try {
    return await voidPromotionRedemptionsForOrder(input);
  } catch (e) {
    console.warn(`[growth] promotion redemption void failed (order ${input.orderType}:${input.orderId}):`, e instanceof Error ? e.message : e);
    return 0;
  }
}

// ─── admin CRUD ──────────────────────────────────────────────────────────────

function serializePromotion(row: {
  id: string; slug: string; nameEn: string; nameFa: string; status: string;
  offerId: string | null; discountType: string; percentBps: number | null;
  amountMinor: bigint | null; currency: string | null; minOrderSubtotalMinor: bigint | null;
  appliesTo: string; productSkus: string[]; category: string | null;
  customerScope: string; customerUserIds: string[]; segmentSlug: string | null;
  startsAt: Date | null; endsAt: Date | null; maxRedemptions: number | null;
  maxRedemptionsPerCustomer: number | null; codeMode: string; code: string | null;
  combinable: boolean; createdAt: Date; updatedAt: Date;
  _count?: { redemptions: number };
}) {
  return {
    id: row.id, slug: row.slug, nameEn: row.nameEn, nameFa: row.nameFa,
    status: row.status, offerId: row.offerId,
    discountType: row.discountType, percentBps: row.percentBps,
    amountMinor: row.amountMinor?.toString() ?? null, currency: row.currency,
    minOrderSubtotalMinor: row.minOrderSubtotalMinor?.toString() ?? null,
    appliesTo: row.appliesTo, productSkus: row.productSkus, category: row.category,
    customerScope: row.customerScope, customerUserIds: row.customerUserIds,
    segmentSlug: row.segmentSlug,
    startsAt: row.startsAt?.toISOString() ?? null, endsAt: row.endsAt?.toISOString() ?? null,
    maxRedemptions: row.maxRedemptions, maxRedemptionsPerCustomer: row.maxRedemptionsPerCustomer,
    codeMode: row.codeMode, code: row.code, combinable: row.combinable,
    redemptions: row._count?.redemptions ?? 0,
    createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listPromotionsAdmin() {
  const rows = await db.growthPromotion.findMany({
    include: { _count: { select: { redemptions: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return rows.map(serializePromotion);
}

export async function createPromotionAdmin(input: Record<string, unknown>, actorId: string) {
  const checked = validatePromotionInput(input);
  if (!checked.ok) throw Object.assign(new Error("GROWTH_PROMO_INVALID"), { code: "GROWTH_PROMO_INVALID", fieldErrors: checked.errors });
  const value = checked.value;
  if (value.offerId !== undefined && value.offerId !== null) {
    const offer = await db.growthOffer.findUnique({ where: { id: value.offerId as string }, select: { id: true } });
    if (!offer) throw Object.assign(new Error("GROWTH_OFFER_NOT_FOUND"), { code: "GROWTH_OFFER_NOT_FOUND" });
  }
  try {
    const row = await db.growthPromotion.create({
      data: {
        slug: value.slug as string,
        nameEn: value.nameEn as string,
        nameFa: value.nameFa as string,
        status: (value.status ?? "DRAFT") as string,
        offerId: (value.offerId as string | null | undefined) ?? null,
        discountType: value.discountType as string,
        percentBps: (value.percentBps as number | null | undefined) ?? null,
        amountMinor: (value.amountMinor as bigint | null | undefined) ?? null,
        currency: (value.currency as string | null | undefined) ?? null,
        minOrderSubtotalMinor: (value.minOrderSubtotalMinor as bigint | null | undefined) ?? null,
        appliesTo: (value.appliesTo as string) ?? "all",
        productSkus: (value.productSkus as string[] | undefined) ?? [],
        category: (value.category as string | null | undefined) ?? null,
        customerScope: (value.customerScope as string) ?? "all",
        customerUserIds: (value.customerUserIds as string[] | undefined) ?? [],
        segmentSlug: (value.segmentSlug as string | null | undefined) ?? null,
        startsAt: (value.startsAt as Date | null | undefined) ?? null,
        endsAt: (value.endsAt as Date | null | undefined) ?? null,
        maxRedemptions: (value.maxRedemptions as number | null | undefined) ?? null,
        maxRedemptionsPerCustomer: (value.maxRedemptionsPerCustomer as number | null | undefined) ?? null,
        codeMode: (value.codeMode as string) ?? "public",
        code: (value.code as string | null | undefined) ?? null,
        combinable: false,
        createdById: actorId,
      },
    });
    const { recordGrowthAudit } = await import("./audit");
    await recordGrowthAudit({ actorId, action: "promotion.create", targetType: "promotion", targetId: row.id, detail: { slug: row.slug } });
    return serializePromotion(row);
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      throw Object.assign(new Error("GROWTH_PROMO_SLUG_TAKEN"), { code: "GROWTH_PROMO_SLUG_TAKEN" });
    }
    throw e;
  }
}

export async function updatePromotionAdmin(id: string, input: Record<string, unknown>, actorId: string) {
  const existing = await db.growthPromotion.findUnique({ where: { id } });
  if (!existing) throw Object.assign(new Error("GROWTH_PROMO_NOT_FOUND"), { code: "GROWTH_PROMO_NOT_FOUND" });
  if (existing.status === "ARCHIVED") throw Object.assign(new Error("GROWTH_PROMO_ARCHIVED_CONFLICT"), { code: "GROWTH_PROMO_ARCHIVED_CONFLICT" });

  const mergedRaw: Record<string, unknown> = {
    slug: existing.slug,
    nameEn: existing.nameEn,
    nameFa: existing.nameFa,
    status: existing.status,
    discountType: existing.discountType,
    percentBps: existing.percentBps,
    amountMinor: existing.amountMinor?.toString(),
    currency: existing.currency,
    minOrderSubtotalMinor: existing.minOrderSubtotalMinor?.toString(),
    appliesTo: existing.appliesTo,
    productSkus: existing.productSkus,
    category: existing.category,
    customerScope: existing.customerScope,
    customerUserIds: existing.customerUserIds,
    segmentSlug: existing.segmentSlug,
    startsAt: existing.startsAt?.toISOString() ?? null,
    endsAt: existing.endsAt?.toISOString() ?? null,
    maxRedemptions: existing.maxRedemptions,
    maxRedemptionsPerCustomer: existing.maxRedemptionsPerCustomer,
    codeMode: existing.codeMode,
    code: existing.code,
    combinable: existing.combinable,
    offerId: existing.offerId,
    ...input,
  };
  const checked = validatePromotionInput(mergedRaw);
  if (!checked.ok) throw Object.assign(new Error("GROWTH_PROMO_INVALID"), { code: "GROWTH_PROMO_INVALID", fieldErrors: checked.errors });
  const value = checked.value;

  if (value.status !== undefined && value.status !== existing.status) {
    // A promotion with redemptions cannot go back to DRAFT (history stays honest).
    if (value.status === "DRAFT") {
      throw Object.assign(new Error("GROWTH_PROMO_INVALID"), {
        code: "GROWTH_PROMO_INVALID",
        fieldErrors: { status: "a promotion with redemptions cannot return to DRAFT" },
      });
    }
  }

  try {
    const row = await db.growthPromotion.update({
      where: { id },
      data: {
        ...(value.slug !== undefined ? { slug: value.slug as string } : {}),
        ...(value.nameEn !== undefined ? { nameEn: value.nameEn as string } : {}),
        ...(value.nameFa !== undefined ? { nameFa: value.nameFa as string } : {}),
        ...(value.status !== undefined ? { status: value.status as string } : {}),
        ...(value.offerId !== undefined ? { offerId: value.offerId as string | null } : {}),
        ...(value.discountType !== undefined ? { discountType: value.discountType as string } : {}),
        ...(value.percentBps !== undefined ? { percentBps: value.percentBps as number | null } : {}),
        ...(value.amountMinor !== undefined ? { amountMinor: value.amountMinor as bigint | null } : {}),
        ...(value.currency !== undefined ? { currency: value.currency as string | null } : {}),
        ...(value.minOrderSubtotalMinor !== undefined ? { minOrderSubtotalMinor: value.minOrderSubtotalMinor as bigint | null } : {}),
        ...(value.appliesTo !== undefined ? { appliesTo: value.appliesTo as string } : {}),
        ...(value.productSkus !== undefined ? { productSkus: value.productSkus as string[] } : {}),
        ...(value.category !== undefined ? { category: value.category as string | null } : {}),
        ...(value.customerScope !== undefined ? { customerScope: value.customerScope as string } : {}),
        ...(value.customerUserIds !== undefined ? { customerUserIds: value.customerUserIds as string[] } : {}),
        ...(value.segmentSlug !== undefined ? { segmentSlug: value.segmentSlug as string | null } : {}),
        ...(value.startsAt !== undefined ? { startsAt: value.startsAt as Date | null } : {}),
        ...(value.endsAt !== undefined ? { endsAt: value.endsAt as Date | null } : {}),
        ...(value.maxRedemptions !== undefined ? { maxRedemptions: value.maxRedemptions as number | null } : {}),
        ...(value.maxRedemptionsPerCustomer !== undefined ? { maxRedemptionsPerCustomer: value.maxRedemptionsPerCustomer as number | null } : {}),
        ...(value.codeMode !== undefined ? { codeMode: value.codeMode as string } : {}),
        ...(value.code !== undefined ? { code: value.code as string | null } : {}),
      },
    });
    const { recordGrowthAudit } = await import("./audit");
    await recordGrowthAudit({
      actorId,
      action: value.status !== undefined && value.status !== existing.status ? "promotion.status" : "promotion.update",
      targetType: "promotion",
      targetId: id,
      detail: { slug: row.slug, status: row.status, from: existing.status },
    });
    return serializePromotion(row);
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      throw Object.assign(new Error("GROWTH_PROMO_SLUG_TAKEN"), { code: "GROWTH_PROMO_SLUG_TAKEN" });
    }
    throw e;
  }
}

export async function deletePromotionAdmin(id: string, actorId: string) {
  const existing = await db.growthPromotion.findUnique({
    where: { id },
    select: { id: true, slug: true, _count: { select: { redemptions: true } } },
  });
  if (!existing) throw Object.assign(new Error("GROWTH_PROMO_NOT_FOUND"), { code: "GROWTH_PROMO_NOT_FOUND" });
  if (existing._count.redemptions > 0) {
    // History stays analyzable — archive instead of delete.
    throw Object.assign(new Error("GROWTH_PROMO_HAS_REDEMPTIONS"), { code: "GROWTH_PROMO_HAS_REDEMPTIONS" });
  }
  await db.growthPromotion.delete({ where: { id } });
  const { recordGrowthAudit } = await import("./audit");
  await recordGrowthAudit({ actorId, action: "promotion.delete", targetType: "promotion", targetId: id, detail: { slug: existing.slug } });
  return { deleted: true };
}
