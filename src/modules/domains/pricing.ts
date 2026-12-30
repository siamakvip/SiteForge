// Pricing — pure, test-locked money math for the Domains feature.
//
// Rule: the customer pays the PROVIDER purchase price + markup, snapshotted
// onto the order at creation time. Provider price changes later NEVER rewrite
// an existing order (immutability is asserted in tests/unit/domains-pricing).

export type TldMarkupOverride = { tld: string; markupOverridePct: number | null };

/** Sale price in USD cents; markup may be overridden per-TLD. */
export function computeSaleCents(
  purchaseUsdCents: number,
  markupPct: number,
  tldOverrides: TldMarkupOverride[] = [],
  tld?: string
): number {
  const override = tld ? tldOverrides.find((o) => o.tld === tld) : undefined;
  const pct = override && override.markupOverridePct !== null && Number.isFinite(override.markupOverridePct)
    ? override.markupOverridePct
    : markupPct;
  const safePct = Math.max(0, Math.min(1000, Math.round(pct)));
  return Math.round(purchaseUsdCents * (1 + safePct / 100));
}

/** Gross margin (USD cents) between the recorded sale and purchase snapshot. */
export function grossMarginCents(saleUsdCents: number, purchaseUsdCents: number): number {
  return saleUsdCents - purchaseUsdCents;
}

/**
 * Price validity window (spec: "دریافت قیمت قطعی و مدت اعتبار قیمت").
 * Quotes carry the moment they were fetched; purchase-time verification
 * against the provider is the real gate (expectedPrice mismatch → fail).
 */
export function quoteValidUntil(fetchedAt: Date, ttlSeconds: number): Date {
  return new Date(fetchedAt.getTime() + Math.max(0, ttlSeconds) * 1000);
}
