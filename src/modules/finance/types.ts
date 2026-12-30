// Payment Adapter CONTRACT (spec §6): the ONLY surface Payment Core consumes.
// Provider SDKs/HTTP live exclusively inside src/modules/finance/adapters/*.
// Every provider response is NORMALIZED here — billing logic never sees a
// Stripe or Dodo shape.

export type NormalizedPaymentStatus =
  | "pending"
  | "processing"
  | "succeeded"
  | "failed"
  | "cancelled";

export type NormalizedCheckout = {
  /** Our handle at the provider (checkout session / payment link id). */
  providerRef: string;
  /** Hosted page the customer is redirected to. */
  redirectUrl: string;
  /** Session expiry, when the provider reports one. */
  expiresAt?: Date;
  /** Sanitized (secret-free) raw response kept for diagnostics. */
  raw?: Record<string, unknown>;
};

export type NormalizedPayment = {
  status: NormalizedPaymentStatus;
  providerPaymentRef?: string;
  /** Amount actually paid (minor units) when succeeded. */
  paidAmountMinor?: bigint;
  currency?: string;
  failureCode?: string;
  failureMessage?: string;
};

export type NormalizedRefundStatus =
  | "pending"
  | "succeeded"
  | "failed"
  | "canceled";

export type NormalizedRefund = {
  status: NormalizedRefundStatus;
  providerRefundRef: string;
  amountMinor?: bigint;
  currency?: string;
  feeMinor?: bigint;
};

export type NormalizedWebhookEvent = {
  /** Provider event id / webhook-id header — the dedupe key. */
  eventId: string;
  /** Provider event type (e.g. "checkout.session.completed"). */
  type: string;
  /** Payment transaction correlation (providerRef or payment id). */
  providerRef?: string;
  providerPaymentRef?: string;
  /** Our transaction id echoed through provider metadata (when present). */
  txId?: string;
  status?: NormalizedPaymentStatus;
  amountMinor?: bigint;
  currency?: string;
  /** Terminal-success event for the payment? (mapping table in adapters) */
  outcome: "payment_succeeded" | "payment_failed" | "refund_updated" | "informational";
  occurredAt?: Date;
  raw: Record<string, unknown>;
};

export type PaymentCapabilities = {
  refund: boolean;
  partialRefund: boolean;
  capture: boolean;
  hostedCheckout: boolean;
  /** Provider can be asked for authoritative payment status (retrieve). */
  retrieve: boolean;
};

/**
 * The adapter interface. Instances are created per-request from encrypted
 * ProviderConfig credentials — no credentials in module scope, none in logs.
 */
export interface PaymentAdapter {
  readonly providerKey: string;
  readonly capabilities: PaymentCapabilities;
  /** Currencies the adapter can actually charge (normalized provider data). */
  getSupportedCurrencies(): string[];

  createCheckout(input: {
    txId: string;
    orderId: string;
    orderNumber: string;
    amountMinor: bigint;
    currency: string;
    description: string;
    customerEmail: string;
    successUrl: string;
    cancelUrl: string;
    metadata: Record<string, string>;
  }): Promise<NormalizedCheckout>;

  /** Authoritative pull — used by payment sync jobs and ambiguous webhooks. */
  retrievePayment(providerRef: string): Promise<NormalizedPayment>;

  /** Only called when capabilities.refund — Unsupported otherwise. */
  refundPayment(input: {
    providerPaymentRef: string;
    amountMinor?: bigint; // undefined = full remaining
    currency: string;
    reason?: string;
    idempotencyKey: string;
  }): Promise<NormalizedRefund>;

  retrieveRefund(providerRefundRef: string): Promise<NormalizedRefund>;

  /**
   * Verify signature + parse. Throws on ANY signature/tolerance failure.
   * Receives the RAW body string (framework untouched) + headers.
   */
  verifyWebhook(input: {
    rawBody: string;
    headers: Record<string, string>;
    credentials: Record<string, string>;
  }): Promise<NormalizedWebhookEvent>;

  /** Cheap connectivity probe for the admin health check. */
  healthCheck?(credentials: Record<string, string>): Promise<{ ok: boolean; detail?: string }>;
}

export class AdapterError extends Error {
  constructor(
    public code: string,
    message?: string
  ) {
    super(message ?? code);
  }
}

export function credentialsFor(key: string): string[] {
  switch (key) {
    case "stripe":
      return ["apiKey", "webhookSecret"];
    case "dodo":
      return ["apiKey", "webhookKey"];
    case "mock":
      return [];
    default:
      return ["apiKey", "webhookSecret"];
  }
}
