// Product & Service Catalog (spec §3). The catalog is the single place where
// sellable items + prices live. Orders SNAPSHOT whatever they sell — catalog
// edits never rewrite past orders. PAST prices of existing orders are frozen
// in OrderItem rows (immutability is enforced by never updating those fields).

import { db } from "@/lib/db";
import { normalizeCurrency } from "./currency";
import { finErr } from "./errors";
import { taxBpsFor } from "./pricing";

export type PriceView = {
  id: string;
  currency: string;
  unitAmountMinor: string; // wire format — string (BigInt-safe)
  interval: "month" | "year" | null;
  active: boolean;
};

export type ProductView = {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  category: string;
  saleType: "ONE_TIME" | "RECURRING" | "USAGE";
  active: boolean;
  renewability: boolean;
  taxCategory: string;
  refundPolicy: string | null;
  cancelPolicy: string | null;
  prices: PriceView[];
};

export function serializePrice(p: { id: string; currency: string; unitAmountMinor: bigint; interval: string | null; active: boolean }): PriceView {
  return {
    id: p.id,
    currency: p.currency,
    unitAmountMinor: p.unitAmountMinor.toString(),
    interval: (p.interval as "month" | "year" | null) ?? null,
    active: p.active,
  };
}

export function serializeProduct(
  p: {
    id: string; sku: string; name: string; description: string | null; category: string;
    saleType: "ONE_TIME" | "RECURRING" | "USAGE"; active: boolean; renewability: boolean;
    taxCategory: string; refundPolicy: string | null; cancelPolicy: string | null;
    prices: Array<{ id: string; currency: string; unitAmountMinor: bigint; interval: string | null; active: boolean }>;
  }
): ProductView {
  return {
    id: p.id,
    sku: p.sku,
    name: p.name,
    description: p.description,
    category: p.category,
    saleType: p.saleType,
    active: p.active,
    renewability: p.renewability,
    taxCategory: p.taxCategory,
    refundPolicy: p.refundPolicy,
    cancelPolicy: p.cancelPolicy,
    prices: p.prices.map(serializePrice),
  };
}

export async function listCatalog(opts: { activeOnly?: boolean } = {}): Promise<ProductView[]> {
  const products = await db.catalogProduct.findMany({
    where: opts.activeOnly ? { active: true } : {},
    orderBy: [{ category: "asc" }, { sku: "asc" }],
    include: { prices: { where: opts.activeOnly ? { active: true } : {}, orderBy: { currency: "asc" } } },
  });
  return products.map(serializeProduct);
}

export async function getProductBySku(sku: string) {
  return db.catalogProduct.findUnique({
    where: { sku },
    include: { prices: { where: { active: true } } },
  });
}

export type UpsertProductInput = {
  sku: string;
  name: string;
  description?: string;
  category: string;
  saleType?: "ONE_TIME" | "RECURRING" | "USAGE";
  active?: boolean;
  renewability?: boolean;
  taxCategory?: string;
  refundPolicy?: string;
  cancelPolicy?: string;
  provisioningHandler?: string;
  provisioningRef?: string;
  prices?: Array<{ currency: string; unitAmountMinor: bigint; interval?: "month" | "year" | null; active?: boolean }>;
};

/**
 * Create-or-update a catalog product. Price rows are never mutated once they
 * may have been ordered — deactivation replaces them (immutability rule).
 */
export async function upsertProduct(input: UpsertProductInput, actorId?: string) {
  const sku = input.sku.trim();
  if (!/^[a-z0-9][a-z0-9._-]{1,63}$/i.test(sku)) throw finErr.invalid("SKU");
  if (!input.name.trim()) throw finErr.invalid("PRODUCT_NAME");

  const data = {
    name: input.name.trim(),
    description: input.description?.trim() || null,
    category: input.category.trim(),
    saleType: input.saleType ?? "ONE_TIME" as const,
    ...(input.active !== undefined ? { active: input.active } : {}),
    ...(input.renewability !== undefined ? { renewability: input.renewability } : {}),
    taxCategory: input.taxCategory ?? "standard",
    refundPolicy: input.refundPolicy?.trim() || null,
    cancelPolicy: input.cancelPolicy?.trim() || null,
    provisioningHandler: input.provisioningHandler ?? "none",
    provisioningRef: input.provisioningRef?.trim() || null,
  };

  const product = await db.catalogProduct.upsert({
    where: { sku },
    update: data,
    create: { sku, ...data },
  });

  if (input.prices) {
    for (const price of input.prices) {
      const currency = normalizeCurrency(price.currency);
      if (price.unitAmountMinor < 0n) throw finErr.invalid("AMOUNT");
      const interval = (price.interval ?? null) as string | null;
      // Exact (currency, interval, amount) row → reactivate if needed. Price
      // rows are immutable history; a missing row is created fresh. For
      // RECURRING products an amount change replaces the ACTIVE row for the
      // same (currency, interval) — one-time presets happily coexist.
      const sameAmount = await db.catalogPrice.findFirst({
        where: { productId: product.id, currency, interval, unitAmountMinor: price.unitAmountMinor },
        select: { id: true, active: true },
      });
      if (sameAmount) {
        if (!sameAmount.active && (price.active ?? true)) {
          await db.catalogPrice.update({ where: { id: sameAmount.id }, data: { active: true } });
        }
        continue;
      }
      if (product.saleType === "RECURRING") {
        await db.catalogPrice.updateMany({
          where: { productId: product.id, currency, interval, active: true },
          data: { active: false },
        });
      }
      await db.catalogPrice.create({
        data: { productId: product.id, currency, unitAmountMinor: price.unitAmountMinor, interval, active: price.active ?? true },
      });
    }
  }
  return getProductBySku(sku);
}

/**
 * Resolve a sellable price for a product at order time. Only ACTIVE price
 * rows are sellable; the tax rate comes from the policy resolver (Phase 3).
 */
export async function resolveSellPrice(input: {
  productId: string;
  currency: string;
  interval?: "month" | "year" | null;
  /** Explicit price-row selection (preset pickers pass the exact price). */
  priceId?: string;
  buyerCountry?: string;
  sellerCountry?: string;
}): Promise<{ priceId: string; unitAmountMinor: bigint; currency: string; interval: "month" | "year" | null; taxBps: number; taxCategory: string }> {
  const currency = normalizeCurrency(input.currency);
  const price = input.priceId
    ? await db.catalogPrice.findFirst({ where: { id: input.priceId, productId: input.productId, active: true } })
    : await db.catalogPrice.findFirst({
        where: {
          productId: input.productId,
          currency,
          interval: (input.interval ?? null) as string | null,
          active: true,
        },
        orderBy: { unitAmountMinor: "asc" },
      });
  if (!price) throw finErr.notFound("PRICE");
  if (!input.priceId && price.currency !== currency) throw finErr.notFound("PRICE");
  const product = await db.catalogProduct.findUnique({
    where: { id: input.productId },
    select: { taxCategory: true, active: true },
  });
  if (!product || !product.active) throw finErr.notFound("PRODUCT");
  return {
    priceId: price.id,
    unitAmountMinor: price.unitAmountMinor,
    currency,
    interval: (price.interval as "month" | "year" | null) ?? null,
    taxBps: taxBpsFor(product.taxCategory, input.buyerCountry ?? "", input.sellerCountry ?? ""),
    taxCategory: product.taxCategory,
  };
}
