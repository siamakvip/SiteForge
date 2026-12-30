// Pricing engine (pure — spec §3/§4): unit prices resolve from the catalog
// price rows, discounts and tax are computed per item, totals are exact
// BigInt math. All functions are deterministic and unit-tested; the service
// layer never re-implements this arithmetic.

import { type WalletSpendKind } from "./currency";

export type PriceLineInput = {
  unitAmountMinor: bigint;
  quantity: number;
  /** Line discount in minor units for the WHOLE line (not per unit). */
  discountMinor?: bigint;
  /** Effective tax rate in basis points (0 = no tax; Phase-3 engine). */
  taxBps?: number;
};

export type ComputedLine = {
  grossMinor: bigint; // unit × qty
  discountMinor: bigint;
  taxableMinor: bigint; // gross − discount
  taxMinor: bigint;
  totalMinor: bigint; // taxable + tax
};

const MAX_QTY = 1_000_000;

export function computeLine(line: PriceLineInput): ComputedLine {
  if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > MAX_QTY) {
    throw new Error("FIN_QUANTITY_INVALID");
  }
  if (line.unitAmountMinor < 0n) throw new Error("FIN_AMOUNT_NEGATIVE");
  const gross = line.unitAmountMinor * BigInt(line.quantity);
  const discount = line.discountMinor ?? 0n;
  if (discount < 0n || discount > gross) throw new Error("FIN_DISCOUNT_INVALID");
  const taxable = gross - discount;
  const bps = Math.round(line.taxBps ?? 0);
  if (bps < 0 || bps > 10_000) throw new Error("FIN_TAX_RATE_INVALID");
  // Half-up rounding in integer math — no floats anywhere.
  const tax = (taxable * BigInt(bps) + 5000n) / 10_000n;
  return {
    grossMinor: gross,
    discountMinor: discount,
    taxableMinor: taxable,
    taxMinor: tax,
    totalMinor: taxable + tax,
  };
}

export type ComputedTotals = {
  subtotalMinor: bigint; // Σ gross
  discountMinor: bigint; // Σ discount
  taxMinor: bigint; // Σ tax
  totalMinor: bigint; // Σ total
};

export function computeTotals(lines: ComputedLine[]): ComputedTotals {
  let subtotal = 0n;
  let discount = 0n;
  let tax = 0n;
  let total = 0n;
  for (const l of lines) {
    subtotal += l.grossMinor;
    discount += l.discountMinor;
    tax += l.taxMinor;
    total += l.totalMinor;
  }
  return { subtotalMinor: subtotal, discountMinor: discount, taxMinor: tax, totalMinor: total };
}

// ---- Promotion discount allocation (0.18.0 — Finance owns discount math) ----
//
// Growth decides WHICH promotion applies (eligibility, scopes, caps — see
// growth/promotions.ts); Finance decides HOW MUCH money comes off and
// snapshots it on the order/invoice. Pure BigInt math, half-up rounding,
// per-line bound: a line can never be discounted below zero.

export type DiscountSpec =
  | { type: "percent"; percentBps: number }
  | { type: "fixed"; amountMinor: bigint };

/**
 * Allocate a promotion across order lines (pure).
 *
 * @param lines order lines in snapshot order (gross = unit × qty).
 * @param eligibleSkus null = every line is eligible; otherwise only lines
 *        whose SKU is listed participate (product-scope promotions).
 * @returns one discountMinor per input line (same order), each ≥ 0 and ≤ the
 *          line's gross. percent: floor per line (bps of the line gross).
 *          fixed: spread left→right, capped per line, remainder stays with
 *          the last eligible line; never exceeds the eligible gross total.
 * @throws FIN_DISCOUNT_INVALID when the fixed amount exceeds the eligible
 *          subtotal (caller refuses the order — Growth's min-subtotal check
 *          should have caught this; the guard is defense in depth).
 */
export function allocateLineDiscount(
  lines: Array<{ sku: string; grossMinor: bigint }>,
  spec: DiscountSpec,
  eligibleSkus: string[] | null
): bigint[] {
  const eligibleIdx = lines.map((l, i) => (eligibleSkus === null || eligibleSkus.includes(l.sku) ? i : -1)).filter((i) => i >= 0);
  const result = lines.map(() => 0n);

  if (spec.type === "percent") {
    if (!Number.isInteger(spec.percentBps) || spec.percentBps < 0 || spec.percentBps > 10_000) {
      throw new Error("FIN_DISCOUNT_INVALID");
    }
    for (const i of eligibleIdx) {
      const gross = lines[i].grossMinor;
      if (gross <= 0n) continue;
      result[i] = (gross * BigInt(spec.percentBps)) / 10_000n;
    }
    return result;
  }

  // fixed — spread across eligible lines, per-line cap at the line gross.
  const eligibleTotal = eligibleIdx.reduce((s, i) => s + lines[i].grossMinor, 0n);
  if (spec.amountMinor < 0n || spec.amountMinor > eligibleTotal) throw new Error("FIN_DISCOUNT_INVALID");
  let remaining = spec.amountMinor;
  for (const i of eligibleIdx) {
    if (remaining <= 0n) break;
    const take = remaining > lines[i].grossMinor ? lines[i].grossMinor : remaining;
    result[i] = take;
    remaining -= take;
  }
  return result;
}

// ---- Tax policy placeholder (Phase 3 replaces the resolver) ----------------
//
// Default: NO tax is invented. A seller in a jurisdiction with VAT/GST/Sales
// Tax configures rates per tax category in Phase 3; until then every product
// bills at taxBps = 0 and the invoice records taxCategory for the future
// breakdown. We never guess a rate for an unknown jurisdiction.

export const DEFAULT_TAX_BPS = 0;

export function taxBpsFor(_taxCategory: string, _buyerCountry: string, _sellerCountry: string): number {
  return DEFAULT_TAX_BPS;
}

// ---- Refund bounds (spec §11) ----------------------------------------------

/** Max refundable for a paid amount with prior refunds (pure). */
export function refundableMinor(paidMinor: bigint, alreadyRefundedMinor: bigint): bigint {
  const rest = paidMinor - alreadyRefundedMinor;
  return rest > 0n ? rest : 0n;
}

/**
 * Proration math for plan changes (Phase 2 — provided NOW as the pure,
 * test-locked primitive): unused fraction of the current period × price.
 * Half-up rounding; returns how much of `amountMinor` remains for the
 * remaining `secondsLeft` of a `secondsTotal` period.
 */
export function prorateUnusedMinor(amountMinor: bigint, secondsLeft: number, secondsTotal: number): bigint {
  if (secondsTotal <= 0 || secondsLeft < 0) return 0n;
  if (secondsLeft >= secondsTotal) return amountMinor;
  return (amountMinor * BigInt(secondsLeft) + BigInt(Math.floor(secondsTotal / 2))) / BigInt(secondsTotal);
}

// ---- Wallet payment composition (spec §7 Wallet Spending) -------------------

export type PaymentSplit = {
  walletMinor: bigint;
  providerMinor: bigint;
};

/** Split a total into wallet + provider portions (provider 0 = wallet-only). */
export function composeSplit(totalMinor: bigint, walletPortionMinor: bigint): PaymentSplit {
  if (walletPortionMinor < 0n || walletPortionMinor > totalMinor) {
    throw new Error("FIN_SPLIT_INVALID");
  }
  return { walletMinor: walletPortionMinor, providerMinor: totalMinor - walletPortionMinor };
}

export type SpendKind = WalletSpendKind;
