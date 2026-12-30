// Order Management (spec §4): every purchase goes through the central order
// system. Payment status and fulfillment status are INDEPENDENT — a paid
// order with outstanding provisioning stays PROCESSING until handlers finish.

import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { normalizeCurrency } from "./currency";
import { finErr } from "./errors";
import { computeLine, computeTotals, allocateLineDiscount, type DiscountSpec } from "./pricing";
import { assertTransition, deriveOrderPaymentStatus } from "./state";
import { takeNumber } from "./numbering";
import { recordFinEvent, FIN_EVENT_TYPES } from "./events";
import { resolveSellPrice, getProductBySku } from "./catalog";
import { claimAttribution, safeReleaseGrowthClaim, type ClaimAttributionResult } from "@/modules/growth/attribution";
import { resolvePromotionForOrder, claimPromotionRedemption, safeVoidPromotionRedemptionsForOrder } from "@/modules/growth/promotions";

type Tx = Prisma.TransactionClient;

export type OrderItemInput = { sku: string; quantity?: number; priceId?: string };

export type CreateOrderInput = {
  userId: string;
  items: OrderItemInput[];
  currency?: string;
  idempotencyKey?: string;
  relatedType?: "site" | "domain" | "subscription";
  relatedId?: string;
  buyerCountry?: string;
  sellerCountry?: string;
  /** SERVED growth event id from the offer CTA (`?growth=<eventId>`) —
   *  ownership/window/product binding are validated server-side; an invalid
   *  claim NEVER fails the order (it is skipped and reported). */
  growthEventId?: string;
  /** Discount CODE string (client sends ONLY the code — never amounts). */
  discountCode?: string;
};

// ---- access (IDOR guard — spec §14) ----------------------------------------

export function assertOrderAccess(
  order: { userId: string } | null,
  viewer: { id: string; role: string }
): void {
  if (!order) throw finErr.notFound("ORDER");
  if (viewer.role !== "ADMIN" && order.userId !== viewer.id) throw finErr.forbidden();
}

// ---- creation ---------------------------------------------------------------

async function billingSnapshot(userId: string): Promise<Record<string, unknown>> {
  const profile = await db.billingProfile.findUnique({ where: { userId } });
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { email: true, name: true },
  });
  if (!user) throw finErr.notFound("USER");
  return profile
    ? {
        type: profile.type,
        fullName: profile.fullName,
        billingEmail: profile.billingEmail,
        phone: profile.phone,
        country: profile.country,
        addressLine1: profile.addressLine1,
        addressLine2: profile.addressLine2,
        city: profile.city,
        state: profile.state,
        postalCode: profile.postalCode,
        taxId: profile.companyTaxId,
      }
    : { type: "INDIVIDUAL", fullName: user.name, billingEmail: user.email, country: null };
}

/**
 * Create a PENDING_PAYMENT order from catalog items. Prices are resolved
 * FRESH from the catalog and SNAPSHOTTED on the items — later catalog edits
 * never rewrite the order. Idempotency: a retried request with the same key
 * returns the SAME order (spec §14 idempotency).
 *
 * 0.18.0 integrations (both fail-safe, both server-side):
 *  - `discountCode` → Growth promotion eligibility resolved BEFORE the tx;
 *    the per-line money allocation is computed here (Finance owns the math)
 *    and the redemption row is written INSIDE the creating transaction under
 *    a per-promotion advisory lock, so usage caps hold under concurrency.
 *  - `growthEventId` → attribution claim INSIDE the creating transaction
 *    (ownership / window / product binding validated in growth/attribution);
 *    a rejected claim is reported, never a failed order.
 */
export async function createOrder(
  input: CreateOrderInput
): Promise<{ id: string; orderNumber: string; attribution?: ClaimAttributionResult; discount?: { code: string; slug: string; discountMinor: string } }> {
  if (!Array.isArray(input.items) || input.items.length === 0) throw finErr.invalid("ITEMS");
  if (input.items.length > 50) throw finErr.invalid("ITEMS");

  // Resolve catalog prices FIRST (before the transaction — pure reads).
  const resolved: Array<{
    product: { id: string; sku: string; name: string; category: string; provisioningRef: string | null; provisioningHandler: string };
    price: { currency: string; unitAmountMinor: bigint; interval: string | null; taxBps: number; taxCategory: string };
    quantity: number;
    sku: string;
    name: string;
    provisioningRef: string | null;
    handler: string;
  }> = [];
  for (const item of input.items) {
    const product = await getProductBySku(item.sku.trim());
    if (!product || !product.active) throw finErr.notFound("PRODUCT");
    const sellable = product.prices.find((p) => p.active);
    if (!sellable) throw finErr.notFound("PRICE");
    const price = await resolveSellPrice({
      productId: product.id,
      currency: input.currency ?? sellable.currency,
      interval: (sellable.interval as "month" | "year" | null) ?? null,
      priceId: item.priceId,
      buyerCountry: input.buyerCountry,
      sellerCountry: input.sellerCountry,
    });
    resolved.push({
      product,
      price,
      quantity: item.quantity ?? 1,
      sku: product.sku,
      name: product.name,
      provisioningRef: product.provisioningRef,
      handler: product.provisioningHandler,
    });
  }

  const currency = normalizeCurrency(resolved[0].price.currency);
  for (const r of resolved) {
    if (r.price.currency !== currency) throw finErr.invalid("CURRENCY_MIX");
  }

  // Idempotent replay — unique key returns the existing order.
  if (input.idempotencyKey) {
    const existing = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
    if (existing) return { id: existing.id, orderNumber: existing.orderNumber };
  }

  const snapshot = await billingSnapshot(input.userId);
  const orderNumber = await takeNumber("order");

  // ---- discount resolution (pre-tx, pure eligibility) -----------------------
  const promoQuote = input.discountCode
    ? await resolvePromotionForOrder({
        code: input.discountCode,
        userId: input.userId,
        currency,
        subtotalMinor: resolved.reduce((s, r) => s + r.price.unitAmountMinor * BigInt(r.quantity), 0n),
        items: resolved.map((r) => ({ sku: r.sku, category: r.product.category })),
      })
    : null;
  if (promoQuote && !promoQuote.ok) {
    throw Object.assign(new Error("GROWTH_PROMO_CODE_INVALID"), {
      code: "GROWTH_PROMO_CODE_INVALID",
      detail: promoQuote.reason,
    });
  }
  const discountSpec: DiscountSpec | null =
    promoQuote && promoQuote.ok
      ? promoQuote.discountType === "percent"
        ? { type: "percent", percentBps: promoQuote.percentBps ?? 0 }
        : { type: "fixed", amountMinor: promoQuote.amountMinor ?? 0n }
      : null;

  // Compute every line + totals BEFORE the create — the order row is born
  // complete (no temporary zero-total state). Discount lines are finalized
  // INSIDE the transaction (after the cap re-check) when a promotion applies.
  const buildItemCreates = (discounts: bigint[] | null) => {
    const itemCreates = resolved.map((r, idx) => {
      const line = computeLine({
        unitAmountMinor: r.price.unitAmountMinor,
        quantity: r.quantity,
        taxBps: r.price.taxBps,
        discountMinor: discounts?.[idx] ?? 0n,
      });
      return {
        productId: r.product.id,
        sku: r.sku,
        name: r.name,
        quantity: r.quantity,
        unitAmountMinor: r.price.unitAmountMinor,
        taxMinor: line.taxMinor,
        totalMinor: line.totalMinor,
        currency,
        interval: r.price.interval,
        provisioningRef: r.provisioningRef,
        metadataJson: { handler: r.handler, taxCategory: r.price.taxCategory } as never,
        _line: line,
      };
    });
    return { itemCreates, totals: computeTotals(itemCreates.map((i) => i._line)) };
  };
  const noDiscount = buildItemCreates(null);

  // ---- creating transaction -------------------------------------------------
  // One transaction covers: promotion cap re-check + order rows + redemption
  // claim + attribution claim. Advisory locks: per-promotion (caps) — the
  // order-numbering sequence is atomic via takeNumber.
  const { order, attribution, appliedDiscount } = await db.$transaction(async (tx) => {
    let discounts: bigint[] | null = null;
    let appliedDiscount: { code: string; slug: string; discountMinor: string } | undefined;
    if (promoQuote && promoQuote.ok && discountSpec) {
      // Serialize claims for THIS promotion (cap check + insert atomic).
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`growth:promo:${promoQuote.promotionId}`}))`;
      const lines = resolved.map((r) => ({ sku: r.sku, grossMinor: r.price.unitAmountMinor * BigInt(r.quantity) }));
      const allocation = allocateLineDiscount(lines, discountSpec, promoQuote.eligibleSkus);
      discounts = allocation;
    }

    const { itemCreates, totals } = discounts ? buildItemCreates(discounts) : noDiscount;
    const taxMinor = itemCreates.reduce((s, i) => s + i._line.taxMinor, 0n);
    const discountMinor = itemCreates.reduce((s, i) => s + i._line.discountMinor, 0n);

    const order = await tx.order.create({
      data: {
        orderNumber,
        userId: input.userId,
        status: "PENDING_PAYMENT",
        currency,
        subtotalMinor: totals.subtotalMinor,
        discountMinor,
        taxMinor,
        totalMinor: totals.subtotalMinor + taxMinor - discountMinor,
        billingSnapshotJson: snapshot as never,
        idempotencyKey: input.idempotencyKey ?? null,
        relatedType: input.relatedType ?? null,
        relatedId: input.relatedId ?? null,
        items: {
          create: itemCreates.map(({ _line, ...data }) => data),
        },
      },
      select: { id: true, orderNumber: true },
    });

    // Discount redemption — inside the same tx; a cap failure aborts the
    // order creation entirely (client retries without the code).
    if (promoQuote && promoQuote.ok) {
      const claim = await claimPromotionRedemption({
        tx,
        promotionId: promoQuote.promotionId,
        userId: input.userId,
        orderType: "finance_order",
        orderId: order.id,
        discountMinor,
        currency,
      });
      if (!claim.claimed) {
        throw Object.assign(new Error("GROWTH_PROMO_CODE_INVALID"), {
          code: "GROWTH_PROMO_CODE_INVALID",
          detail: claim.reason,
        });
      }
      appliedDiscount = {
        code: normalizeCodeForReport(input.discountCode),
        slug: promoQuote.slug,
        discountMinor: discountMinor.toString(),
      };
    }

    // Attribution claim — a rejected/failed claim NEVER fails the order.
    let attribution: ClaimAttributionResult = { applied: false, reason: "event_not_found" };
    if (input.growthEventId) {
      try {
        attribution = await claimAttribution(
          {
            userId: input.userId,
            eventId: input.growthEventId,
            orderType: "finance_order",
            orderId: order.id,
            itemSkus: itemCreates.map((i) => i.sku),
          },
          tx
        );
      } catch (e) {
        // Infrastructure failure — skip attribution, keep the order (the
        // settle-side sweeper recovers claims; a skipped claim is just
        // unattributed analytics).
        console.warn(`[growth] attribution claim error on order ${order.id}:`, e instanceof Error ? e.message : e);
        attribution = { applied: false, reason: "event_not_found" };
      }
    }

    return { order, attribution, appliedDiscount };
  });

  await recordFinEvent({
    type: FIN_EVENT_TYPES.ORDER_CREATED,
    userId: input.userId,
    orderId: order.id,
    detail: {
      orderNumber,
      currency,
      items: resolved.length,
      ...(attribution.applied ? { growthAttributed: true } : {}),
      ...(attribution.applied ? {} : input.growthEventId ? { growthAttributionRejected: attribution.reason } : {}),
      ...(appliedDiscount ? { discountCode: appliedDiscount.code, discountMinor: appliedDiscount.discountMinor } : {}),
    },
  });
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    ...(input.growthEventId ? { attribution } : {}),
    ...(appliedDiscount ? { discount: appliedDiscount } : {}),
  };
}

/** Codes are reported normalized-uppercase in events/responses. */
function normalizeCodeForReport(code: string | undefined): string {
  return (code ?? "").trim().toUpperCase();
}

async function orderTotals(tx: Tx, orderId: string): Promise<{ totalMinor: bigint; paidMinor: bigint; refundedMinor: bigint; currency: string; status: string; userId: string }> {
  // MUST read through the CALLER'S transaction — a db (global) read inside an
  // open transaction sees the pre-transaction snapshot and CLOBBERS the
  // earlier writes of the same tx (split payments under-pay the order).
  const order = await tx.order.findUnique({
    where: { id: orderId },
    select: { totalMinor: true, paidMinor: true, refundedMinor: true, currency: true, status: true, userId: true },
  });
  if (!order) throw finErr.notFound("ORDER");
  return order;
}

/** Internal (settlement path): apply a confirmed payment to the order. */
export async function applyPaymentToOrder(
  tx: Tx,
  input: { orderId: string; amountMinor: bigint; paymentTxnId: string }
): Promise<{ fullyPaid: boolean }> {
  const order = await orderTotals(tx, input.orderId);
  const incoming = input.amountMinor;
  if (incoming <= 0n) throw new Error("FIN_AMOUNT_ZERO");
  const newPaid = order.paidMinor + incoming;
  if (newPaid > order.totalMinor) throw new Error("FIN_AMOUNT_MISMATCH:order-overpayment");

  const paidStatus = deriveOrderPaymentStatus(order.totalMinor, newPaid, order.refundedMinor);
  const nextStatus = paidStatus === "PAID" && order.status === "PENDING_PAYMENT" ? "PAID" : order.status;
  if (nextStatus !== order.status) assertTransition("order", order.status, nextStatus);

  await tx.order.update({
    where: { id: input.orderId },
    data: {
      paidMinor: newPaid,
      paymentStatus: paidStatus,
      ...(nextStatus !== order.status ? { status: nextStatus as never, paidAt: new Date() } : {}),
    },
  });
  return { fullyPaid: paidStatus === "PAID" };
}

/** Refund application (spec §11) — shared by refund settlement paths. */
export async function applyRefundToOrder(
  tx: Tx,
  input: { orderId: string; amountMinor: bigint }
): Promise<void> {
  const order = await orderTotals(tx, input.orderId);
  const newRefunded = order.refundedMinor + input.amountMinor;
  if (newRefunded > order.paidMinor) throw new Error("FIN_REFUND_EXCEEDS_PAID");
  const paidStatus = deriveOrderPaymentStatus(order.totalMinor, order.paidMinor, newRefunded);
  const nextStatus = newRefunded === order.paidMinor
    ? "REFUNDED"
    : ["PAID", "PROCESSING", "COMPLETED", "FAILED"].includes(order.status)
      ? "PARTIALLY_REFUNDED"
      : order.status;
  if (nextStatus !== order.status) assertTransition("order", order.status, nextStatus);
  await tx.order.update({
    where: { id: input.orderId },
    data: { refundedMinor: newRefunded, paymentStatus: paidStatus, status: nextStatus as never },
  });
}

/** Customer cancel — only while PENDING_PAYMENT (nothing has been captured). */
export async function cancelOrder(orderId: string, userId: string, role: string): Promise<void> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    select: { id: true, userId: true, status: true, paidMinor: true },
  });
  assertOrderAccess(order, { id: userId, role });
  if (!order || order.paidMinor > 0n) throw finErr.orderNotPayable();
  assertTransition("order", order.status, "CANCELLED");
  // Conditional write: a settlement committing between the read above and the
  // update must win — the cancel applies ONLY to still-unpaid orders (a
  // paid+cancelled order would strand real money with no reconciliation flag).
  const cancelled = await db.order.updateMany({
    where: { id: order.id, status: "PENDING_PAYMENT", paidMinor: 0n },
    data: { status: "CANCELLED", cancelledAt: new Date() },
  });
  if (cancelled.count === 0) throw finErr.orderNotPayable();
  // Analytics-side releases (fail-safe, never affect the cancel outcome):
  // a cancelled order frees its PENDING growth claim (the click stays
  // claimable by a new order within the window) and VOIDs its discount
  // redemption rows (a cancelled order must not burn a limited code).
  await safeReleaseGrowthClaim({ orderType: "finance_order", orderId: order.id });
  await safeVoidPromotionRedemptionsForOrder({ orderType: "finance_order", orderId: order.id });
  await recordFinEvent({
    type: FIN_EVENT_TYPES.ORDER_CANCELLED,
    userId,
    orderId: order.id,
    actorId: userId,
    actorRole: role,
  });
}

/** Mark fulfillment outcome (provisioning handlers report through here). */
export async function setFulfillment(
  orderId: string,
  outcome: "SUCCEEDED" | "FAILED" | "IN_PROGRESS",
  detail?: Record<string, unknown>
): Promise<void> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    select: { status: true, fulfillmentStatus: true },
  });
  if (!order) throw finErr.notFound("ORDER");
  const status =
    outcome === "SUCCEEDED" && order.status === "PAID"
      ? "COMPLETED"
      : outcome === "SUCCEEDED" && order.status === "PROCESSING"
        ? "COMPLETED"
        : outcome === "FAILED" && ["PAID", "PROCESSING"].includes(order.status)
          ? "PROCESSING"
          : order.status;
  if (status !== order.status) assertTransition("order", order.status, status);
  await db.order.update({
    where: { id: orderId },
    data: { fulfillmentStatus: outcome, status: status as never },
  });
  await recordFinEvent({
    type: outcome === "SUCCEEDED" ? FIN_EVENT_TYPES.ORDER_COMPLETED : FIN_EVENT_TYPES.ORDER_FULFILLMENT_FAILED,
    orderId,
    detail,
  });
}

// ---- reads -------------------------------------------------------------------

export async function listOrdersForUser(userId: string, take = 100) {
  return db.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take,
    include: { items: true },
  });
}

export async function getOrderForViewer(orderId: string, viewer: { id: string; role: string }) {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      transactions: { orderBy: { createdAt: "desc" } },
      invoices: true,
      reservations: true,
    },
  });
  assertOrderAccess(order, viewer);
  return order;
}
