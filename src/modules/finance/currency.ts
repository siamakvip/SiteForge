// Money math for Finance Core (spec §7/§14): every amount is an integer in
// the currency's SMALLEST unit, carried as BigInt end-to-end. Floats are
// FORBIDDEN for money — decimal strings are parsed with integer arithmetic.
//
// The exponent table is the ISO-4217 minor-unit exponent, with one pragmatic
// exception: IRR is stored as whole rials (exponent 0) — Iran's market
// convention; the dinar subunit is not used. Unknown currencies THROW (money
// math must never guess); add real currencies to the table explicitly.

export type CurrencyExponents = Readonly<Record<string, number>>;

export const CURRENCY_EXPONENTS: CurrencyExponents = {
  USD: 2,
  EUR: 2,
  GBP: 2,
  CHF: 2,
  CAD: 2,
  AUD: 2,
  NZD: 2,
  AED: 2,
  SAR: 2,
  QAR: 2,
  TRY: 2,
  AFN: 2,
  CNY: 2,
  INR: 2,
  RUB: 2,
  UAH: 2,
  SGD: 2,
  HKD: 2,
  MYR: 2,
  IDR: 2,
  PHP: 2,
  THB: 2,
  NGN: 2,
  ZAR: 2,
  BRL: 2,
  MXN: 2,
  ARS: 2,
  CLP: 0, // ISO-4217 zero-decimal
  ISK: 0,
  JPY: 0, // zero-decimal
  KRW: 0, // zero-decimal
  VND: 0, // zero-decimal
  UGX: 0,
  // Three-decimal currencies (rare, kept for correctness):
  BHD: 3,
  KWD: 3,
  OMR: 3,
  TND: 3,
  JOD: 3,
  IQD: 3,
  // Pragmatic: whole rials (see header comment).
  IRR: 0,
};

export class CurrencyError extends Error {
  code = "FIN_CURRENCY_UNKNOWN";
  constructor(public currency: string) {
    super(`Unknown currency: ${currency}`);
  }
}

export function assertCurrency(currency: string): void {
  const c = currency.toUpperCase();
  if (!(c in CURRENCY_EXPONENTS)) throw new CurrencyError(currency);
}

/** ISO-4217 minor-unit exponent (digits after the decimal point). */
export function minorUnits(currency: string): number {
  const c = currency.toUpperCase();
  const exp = CURRENCY_EXPONENTS[c];
  if (exp === undefined) throw new CurrencyError(currency);
  return exp;
}

export function normalizeCurrency(currency: string): string {
  const c = currency.trim().toUpperCase();
  assertCurrency(c);
  return c;
}

export function isSupportedCurrency(currency: string): boolean {
  return currency.toUpperCase() in CURRENCY_EXPONENTS;
}

const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);

/**
 * BigInt → provider-API number. Stripe/Dodo want JSON numbers; we only ever
 * hand out integers that are exactly representable (checked, never truncated).
 */
export function toProviderAmount(amountMinor: bigint): number {
  if (amountMinor > MAX_SAFE || amountMinor < 0n) {
    throw new Error("FIN_AMOUNT_NOT_SAFE_INTEGER");
  }
  return Number(amountMinor);
}

/** Decimal string → minor units with pure integer arithmetic (no floats). */
export function fromDecimalString(decimal: string, currency: string): bigint {
  const exp = minorUnits(currency);
  const s = decimal.trim();
  const m = /^-?\d+(\.\d+)?$/.exec(s);
  if (!m) throw new Error("FIN_AMOUNT_MALFORMED");
  const negative = s.startsWith("-");
  const body = negative ? s.slice(1) : s;
  const [intPart, fracPart = ""] = body.split(".");
  if (fracPart.length > exp) {
    // Never silently round money — reject over-precision instead.
    throw new Error("FIN_AMOUNT_OVERPRECISE");
  }
  const fracPadded = fracPart.padEnd(exp, "0");
  const digits = `${intPart}${exp === 0 ? "" : fracPadded}`.replace(/^0+(?=\d)/, "");
  const value = BigInt(digits || "0");
  return negative ? -value : value;
}

/** Minor units → canonical decimal string ("12.34", "500" for exp 0). */
export function toDecimalString(amountMinor: bigint, currency: string): string {
  const exp = minorUnits(currency);
  const negative = amountMinor < 0n;
  const abs = negative ? -amountMinor : amountMinor;
  const s = abs.toString();
  if (exp === 0) return negative ? `-${s}` : s;
  if (s.length <= exp) {
    const frac = s.padStart(exp, "0");
    return `${negative ? "-" : ""}0.${frac}`;
  }
  return `${negative ? "-" : ""}${s.slice(0, -exp)}.${s.slice(-exp)}`;
}

/**
 * Human display string. English grouping (12,345.00) — financial documents
 * must not depend on locale-aware Number formatting (deterministic output
 * for invoices and tests).
 */
export function formatMoney(amountMinor: bigint, currency: string): string {
  const c = currency.toUpperCase();
  const dec = toDecimalString(amountMinor, c);
  const [int, frac] = dec.split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const fracPart = frac !== undefined ? `.${frac}` : "";
  return `${grouped}${fracPart} ${c}`;
}

// ---- JSON serialization (BigInt never crosses the wire directly) ----------

/** Amount → JSON-safe string (the wire format for all money fields). */
export function moneyToJson(amountMinor: bigint): string {
  return amountMinor.toString();
}

/** JSON string → BigInt (validates digits only). */
export function moneyFromJson(value: unknown, field: string): bigint {
  if (typeof value === "string" && /^-?\d+$/.test(value)) return BigInt(value);
  if (typeof value === "number" && Number.isSafeInteger(value)) return BigInt(value);
  throw new Error(`FIN_MONEY_FIELD_INVALID:${field}`);
}

/**
 * Spend-order allocator for wallet payments (pure — unit-tested).
 *
 * Promo credit burns first, then refunds, then manual adjustments, and REAL
 * money (CASH) last — the customer-friendly, standard order. Returns the
 * per-kind split of `requested`, or null when the total balance is
 * insufficient. Never mutates inputs.
 */
export const WALLET_SPEND_ORDER = ["PROMO", "REFUND", "MANUAL", "CASH"] as const;
export type WalletSpendKind = (typeof WALLET_SPEND_ORDER)[number];

export function allocateWalletSpend(
  balances: Partial<Record<WalletSpendKind, bigint>>,
  requested: bigint
): Partial<Record<WalletSpendKind, bigint>> | null {
  if (requested < 0n) throw new Error("FIN_AMOUNT_NEGATIVE");
  const available = WALLET_SPEND_ORDER.reduce(
    (sum, k) => sum + (balances[k] ?? 0n),
    0n
  );
  if (requested > available) return null;
  const out: Partial<Record<WalletSpendKind, bigint>> = {};
  let left = requested;
  for (const k of WALLET_SPEND_ORDER) {
    if (left === 0n) break;
    const b = balances[k] ?? 0n;
    if (b <= 0n) continue;
    const take = b < left ? b : left;
    out[k] = take;
    left -= take;
  }
  return out;
}
