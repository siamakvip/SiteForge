// Order Management (spec §4): every purchase goes through the central order
// system. Payment status and fulfillment status are INDEPENDENT — a paid
// order with outstanding provisioning stays PROCESSING until handlers finish.

import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { normalizeCurrency } from "./currency";
import { finErr } from "./errors";
import { computeLine, computeTotals } from "./pricing";
import { assertTransition, deriveOrderPaymentStatus } from "./state";
import { takeNumber } from "./numbering";
import { recordFinEvent, FIN_EVENT_TYPES } from "./events";
import { resolveSellPrice, getProductBySku } from "./catalog";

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
 */
export async function createOrder(input: CreateOrderInput): Promise<{ id: string; orderNumber: string }> {
  if (!Array.isArray(input.items) || input.items.length === 0) throw finErr.invalid("ITEMS");
  if (input.items.length > 50) throw finErr.invalid("ITEMS");

  // Resolve catalog prices FIRST (before the transaction — pure reads).
  const resolved = [];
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

  // Compute every line + totals BEFORE the create — the order row is born
  // complete (no temporary zero-total state).
  const itemCreates = resolved.map((r) => {
    const line = computeLine({
      unitAmountMinor: r.price.unitAmountMinor,
      quantity: r.quantity,
      taxBps: r.price.taxBps,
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
  const totals = computeTotals(itemCreates.map((i) => i._line));
  const taxMinor = itemCreates.reduce((s, i) => s + i._line.taxMinor, 0n);
  const discountMinor = itemCreates.reduce((s, i) => s + i._line.discountMinor, 0n);

  const order = await db.order.create({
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

  await recordFinEvent({
    type: FIN_EVENT_TYPES.ORDER_CREATED,
    userId: input.userId,
    orderId: order.id,
    detail: { orderNumber, currency, items: resolved.length },
  });
  return order;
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
