// Quotation / Proforma (spec §5): advisory pricing documents with a validity
// window. Quotes do NOT reserve stock, move money, or promise availability —
// converting a quote creates a fresh order with FRESH prices (re-resolved at
// order time, exactly like a direct purchase).

import { db } from "@/lib/db";
import { normalizeCurrency } from "./currency";
import { finErr } from "./errors";
import { computeLine, computeTotals } from "./pricing";
import { takeNumber } from "./numbering";
import { recordFinEvent } from "./events";
import { resolveSellPrice, getProductBySku } from "./catalog";

export type QuoteItem = {
  sku: string;
  name: string;
  quantity: number;
  unitAmountMinor: bigint;
  taxMinor: bigint;
  totalMinor: bigint;
};

export type CreateQuoteInput = {
  userId: string;
  items: Array<{ sku: string; quantity?: number }>;
  currency?: string;
  validDays?: number;
};

export async function createQuote(input: CreateQuoteInput): Promise<{ id: string; quoteNumber: string }> {
  if (!Array.isArray(input.items) || input.items.length === 0) throw finErr.invalid("ITEMS");

  const items: QuoteItem[] = [];
  let currency = input.currency ? normalizeCurrency(input.currency) : "";
  for (const item of input.items) {
    const product = await getProductBySku(item.sku.trim());
    if (!product || !product.active) throw finErr.notFound("PRODUCT");
    const sellable = product.prices.find((p) => p.active);
    if (!sellable) throw finErr.notFound("PRICE");
    const price = await resolveSellPrice({ productId: product.id, currency: currency || sellable.currency });
    if (!currency) currency = price.currency;
    if (price.currency !== currency) throw finErr.invalid("CURRENCY_MIX");
    const line = computeLine({
      unitAmountMinor: price.unitAmountMinor,
      quantity: item.quantity ?? 1,
      taxBps: price.taxBps,
    });
    items.push({
      sku: product.sku,
      name: product.name,
      quantity: item.quantity ?? 1,
      unitAmountMinor: price.unitAmountMinor,
      taxMinor: line.taxMinor,
      totalMinor: line.totalMinor,
    });
  }

  const totals = computeTotals(
    items.map((i) => computeLine({ unitAmountMinor: i.unitAmountMinor, quantity: i.quantity, taxBps: 0 }))
  );
  const taxMinor = items.reduce((s, i) => s + i.taxMinor, 0n);
  const validDays = input.validDays ?? 14;
  const quoteNumber = await takeNumber("quote");
  const itemsJson = items.map((i) => ({
    sku: i.sku,
    name: i.name,
    quantity: i.quantity,
    unitAmountMinor: i.unitAmountMinor.toString(),
    taxMinor: i.taxMinor.toString(),
    totalMinor: i.totalMinor.toString(),
  }));

  const quote = await db.quote.create({
    data: {
      quoteNumber,
      userId: input.userId,
      status: "SENT",
      currency,
      subtotalMinor: totals.subtotalMinor,
      taxMinor,
      totalMinor: totals.subtotalMinor + taxMinor,
      itemsJson: itemsJson as never,
      validUntil: new Date(Date.now() + validDays * 24 * 3600 * 1000),
    },
    select: { id: true, quoteNumber: true },
  });
  await recordFinEvent({
    type: "quote.created",
    userId: input.userId,
    detail: { quoteNumber, currency, totalMinor: (totals.subtotalMinor + taxMinor).toString() },
  });
  return quote;
}

/**
 * Convert an ACCEPTED, unexpired quote into a real order. Prices are
 * RE-RESOLVED (the quote is advisory — the catalog wins at purchase time).
 */
export async function convertQuote(quoteId: string, userId: string, role: string): Promise<{ id: string; orderNumber: string }> {
  const quote = await db.quote.findUnique({ where: { id: quoteId } });
  if (!quote) throw finErr.notFound("QUOTE");
  if (role !== "ADMIN" && quote.userId !== userId) throw finErr.forbidden();
  if (quote.status === "REJECTED" || quote.status === "EXPIRED") throw finErr.invalid("QUOTE_STATUS");
  if (quote.validUntil.getTime() < Date.now()) {
    await db.quote.update({ where: { id: quote.id }, data: { status: "EXPIRED" } });
    throw finErr.invalid("QUOTE_STATUS");
  }
  const items = (quote.itemsJson as Array<{ sku: string; quantity: number }>) ?? [];
  const { createOrder } = await import("./orders");
  const order = await createOrder({ userId: quote.userId, items, currency: quote.currency });
  await db.quote.update({ where: { id: quote.id }, data: { status: "ACCEPTED", orderId: order.id } });
  return order;
}
