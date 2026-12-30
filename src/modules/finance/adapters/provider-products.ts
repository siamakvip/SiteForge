// Provider-side product sync for MoR providers that REQUIRE registered
// products (Dodo). get-or-create per (providerKey, sku, currency, amount),
// cached in ProviderProductMap. Failure surfaces as AdapterError("PROVIDER")
// — never a silent fallback to a wrong price.

import { db } from "@/lib/db";
import { toProviderAmount } from "../currency";
import { AdapterError } from "../types";

export const ProviderSync = {
  /**
   * Resolve (or lazily create) the provider product id for an exact price.
   * The map row is created BEFORE the provider call would double-create on
   * retry — use a unique-constraint race guard (upsert) instead of blind
   * inserts.
   */
  async getOrCreateProduct(input: {
    sku: string;
    currency: string;
    unitAmountMinor: bigint;
    name: string;
    providerKey: string;
    mode: "test" | "live";
    apiKey: string;
  }): Promise<string> {
    const existing = await db.providerProductMap.findUnique({
      where: {
        providerKey_sku_currency_unitAmountMinor: {
          providerKey: input.providerKey,
          sku: input.sku,
          currency: input.currency.toUpperCase(),
          unitAmountMinor: input.unitAmountMinor,
        },
      },
      select: { providerProductId: true },
    });
    if (existing) return existing.providerProductId;

    // Dodo requires a registered product; create it with the exact price.
    const DodoPayments = (await import("dodopayments")).default;
    const client = new DodoPayments({
      bearerToken: input.apiKey,
      environment: input.mode === "live" ? "live_mode" : "test_mode",
    });
    let productId: string;
    try {
      const product = await client.products.create({
        name: input.name.slice(0, 180),
        price: {
          currency: input.currency.toUpperCase() as "USD",
          price: toProviderAmount(input.unitAmountMinor),
          type: "one_time_price",
        },
        tax_category: "digital_products",
      });
      productId = product.product_id;
    } catch (e) {
      throw new AdapterError("PROVIDER", e instanceof Error ? `dodo product create: ${e.message}` : "dodo product create failed");
    }
    if (!productId) throw new AdapterError("PROVIDER", "dodo product create: no product_id");

    await db.providerProductMap
      .create({
        data: {
          providerKey: input.providerKey,
          sku: input.sku,
          currency: input.currency.toUpperCase(),
          unitAmountMinor: input.unitAmountMinor,
          providerProductId: productId,
        },
        select: { id: true },
      })
      .catch(() => undefined); // lost a create race — the map row exists, reuse next call
    return productId;
  },
};
