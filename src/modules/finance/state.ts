// Financial state machines (spec §4/§5/§6) — PURE, test-locked transition
// tables. Services may only move a document through these tables; no ad-hoc
// status writes anywhere else in the codebase.

export const ORDER_STATUS_TRANSITIONS: Readonly<Record<string, readonly string[]>> = {
  DRAFT: ["PENDING_PAYMENT", "CANCELLED"],
  PENDING_PAYMENT: ["PAID", "CANCELLED", "FAILED"],
  PAID: ["PROCESSING", "COMPLETED", "PARTIALLY_REFUNDED", "REFUNDED"],
  PROCESSING: ["COMPLETED", "FAILED", "PARTIALLY_REFUNDED", "REFUNDED"],
  COMPLETED: ["PARTIALLY_REFUNDED", "REFUNDED"],
  FAILED: ["PARTIALLY_REFUNDED", "REFUNDED"],
  PARTIALLY_REFUNDED: ["REFUNDED"],
  REFUNDED: [],
  CANCELLED: [],
};

export const INVOICE_STATUS_TRANSITIONS: Readonly<Record<string, readonly string[]>> = {
  DRAFT: ["OPEN", "VOID"], // finalize or void — DRAFT is the only editable state
  OPEN: ["PARTIALLY_PAID", "PAID", "PAST_DUE", "VOID", "UNCOLLECTIBLE"],
  PARTIALLY_PAID: ["PAID", "PAST_DUE", "VOID", "UNCOLLECTIBLE"],
  PAST_DUE: ["PAID", "PARTIALLY_PAID", "VOID", "UNCOLLECTIBLE"],
  PAID: [],
  VOID: [],
  UNCOLLECTIBLE: [],
};

export const PAYMENT_TXN_TRANSITIONS: Readonly<Record<string, readonly string[]>> = {
  PENDING: ["PROCESSING", "SUCCEEDED", "FAILED", "CANCELLED", "EXPIRED"],
  PROCESSING: ["SUCCEEDED", "FAILED", "CANCELLED", "EXPIRED"],
  SUCCEEDED: [],
  FAILED: [],
  CANCELLED: [],
  EXPIRED: [],
};

export type DocKind = "order" | "invoice" | "payment";

const TABLES: Record<DocKind, Readonly<Record<string, readonly string[]>>> = {
  order: ORDER_STATUS_TRANSITIONS,
  invoice: INVOICE_STATUS_TRANSITIONS,
  payment: PAYMENT_TXN_TRANSITIONS,
};

/** Pure check: may `from` move to `to`? */
export function canTransition(kind: DocKind, from: string, to: string): boolean {
  return TABLES[kind][from]?.includes(to) ?? false;
}

/** Assert + return the target status, or throw FIN_TRANSITION_INVALID. */
export function assertTransition(kind: DocKind, from: string, to: string): string {
  if (!canTransition(kind, from, to)) throw new Error(`FIN_TRANSITION_INVALID:${kind}:${from}->${to}`);
  return to;
}

/**
 * Which payment status does an order have given paid/refunded vs total?
 * Pure derivation — the DB column is always written from this function.
 */
export function deriveOrderPaymentStatus(
  totalMinor: bigint,
  paidMinor: bigint,
  refundedMinor: bigint
): "UNPAID" | "PARTIALLY_PAID" | "PAID" | "PARTIALLY_REFUNDED" | "REFUNDED" {
  if (refundedMinor >= paidMinor && refundedMinor > 0n && paidMinor > 0n) return "REFUNDED";
  if (refundedMinor > 0n) return "PARTIALLY_REFUNDED";
  if (paidMinor >= totalMinor && totalMinor > 0n) return "PAID";
  if (paidMinor > 0n) return "PARTIALLY_PAID";
  return "UNPAID";
}

/**
 * Invoice payment application (pure): given current paid + a new confirmed
 * amount vs total → new invoice status. Refuses overpayment.
 */
export function applyInvoicePayment(
  totalMinor: bigint,
  currentPaidMinor: bigint,
  incomingMinor: bigint
): { paidMinor: bigint; remainingMinor: bigint; status: "PARTIALLY_PAID" | "PAID" } {
  if (incomingMinor <= 0n) throw new Error("FIN_AMOUNT_ZERO");
  const newPaid = currentPaidMinor + incomingMinor;
  if (newPaid > totalMinor) throw new Error("FIN_AMOUNT_MISMATCH:overpayment");
  return {
    paidMinor: newPaid,
    remainingMinor: totalMinor - newPaid,
    status: newPaid === totalMinor ? "PAID" : "PARTIALLY_PAID",
  };
}

/**
 * Refund bound check (pure, spec §11): a refund may never exceed the
 * remaining refundable amount of a payment.
 */
export function assertRefundAllowed(
  txPaidMinor: bigint,
  txRefundedMinor: bigint,
  refundAmountMinor: bigint
): bigint {
  if (refundAmountMinor <= 0n) throw new Error("FIN_AMOUNT_ZERO");
  const rest = txPaidMinor - txRefundedMinor;
  if (refundAmountMinor > rest) throw new Error("FIN_REFUND_EXCEEDS_PAID");
  return refundAmountMinor;
}
