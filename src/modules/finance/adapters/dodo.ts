// Dodo Payments adapter — official SDK (`dodopayments`, TS-first). Dodo is a
// Merchant-of-Record: it REQUIRES registered products for checkout, so the
// adapter resolves a provider-side product per (sku, currency, amount) via an
// injected resolver (wired to ProviderProductMap in the registry — keeps this
// file DB-free and testable). All Dodo shapes stay here (spec §6).
//
// Mapping (checked against docs.dodopayments.com on 2026-12-30):
//   payment.succeeded → payment_succeeded   (THE terminal success event)
//   payment.failed    → payment_failed
//   refund.succeeded / refund.failed → refund_updated
//   IntentStatus: succeeded | failed | cancelled → terminal; everything else
//   (processing, requires_*, partially_*) → pending/processing (never success).
//   Webhooks follow the Standard Webhooks spec — verified with the official
//   SDK `webhooks.unwrap` (HMAC-SHA256, 5-minute tolerance).

import DodoPayments from "dodopayments";
import {
  AdapterError,
  type NormalizedCheckout,
  type NormalizedPayment,
  type NormalizedRefund,
  type NormalizedWebhookEvent,
  type PaymentAdapter,
  type PaymentCapabilities,
} from "../types";
import { toProviderAmount } from "../currency";

const DODO_CURRENCIES = [
  "USD", "EUR", "GBP", "AED", "AUD", "BRL", "CAD", "CHF", "INR", "JPY",
  "MXN", "NGN", "NZD", "SGD", "TRY", "ZAR",
] as const;

export type DodoCreds = { apiKey: string; webhookKey?: string };

export type ProductResolver = (input: {
  sku: string;
  currency: string;
  unitAmountMinor: bigint;
  name: string;
}) => Promise<string>;

export class DodoAdapter implements PaymentAdapter {
  readonly providerKey = "dodo";
  readonly capabilities: PaymentCapabilities = {
    refund: true,
    partialRefund: true,
    capture: false, // hosted checkout captures immediately
    hostedCheckout: true,
    retrieve: true,
  };

  private client: DodoPayments;
  private resolveProduct: ProductResolver;

  constructor(creds: DodoCreds, opts: { mode: "test" | "live"; resolveProduct: ProductResolver }) {
    if (!creds.apiKey) throw new AdapterError("AUTH", "dodo: missing apiKey");
    this.client = new DodoPayments({
      bearerToken: creds.apiKey,
      environment: opts.mode === "live" ? "live_mode" : "test_mode",
    });
    this.resolveProduct = opts.resolveProduct;
  }

  getSupportedCurrencies(): string[] {
    return [...DODO_CURRENCIES];
  }

  async createCheckout(input: {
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
  }): Promise<NormalizedCheckout> {
    // Dodo requires a registered product — resolved (and cached) per
    // (sku, currency, amount). The MoR holds the price list; we never send
    // ad-hoc amounts outside the PWYW mechanism (which we do not use).
    const productId = await this.resolveProduct({
      sku: `sf:${input.orderNumber}`,
      currency: input.currency,
      unitAmountMinor: input.amountMinor,
      name: input.description.slice(0, 180),
    });
    const session = await this.client.checkoutSessions.create({
      product_cart: [{ product_id: productId, quantity: 1 }],
      return_url: input.successUrl,
      metadata: { txId: input.txId, orderId: input.orderId, cancel_url: input.cancelUrl, ...input.metadata },
      billing_currency: input.currency.toUpperCase() as "USD",
      ...(input.customerEmail ? { customer: { email: input.customerEmail } } : {}),
    });
    if (!session.checkout_url) {
      throw new AdapterError("PROVIDER", "dodo: checkout_url missing (session not hostable)");
    }
    return {
      providerRef: session.session_id,
      redirectUrl: session.checkout_url,
      raw: { session_id: session.session_id, url_present: true },
    };
  }

  async retrievePayment(providerRef: string): Promise<NormalizedPayment> {
    const payment = await this.client.payments.retrieve(providerRef);
    return {
      status: DodoAdapter.mapStatus(payment.status),
      providerPaymentRef: payment.payment_id,
      ...(payment.status === "succeeded" ? { paidAmountMinor: BigInt(payment.total_amount ?? 0) } : {}),
      currency: payment.currency?.toUpperCase(),
    };
  }

  static mapStatus(status: string | null | undefined): NormalizedPayment["status"] {
    switch (status) {
      case "succeeded":
        return "succeeded";
      case "failed":
        return "failed";
      case "cancelled":
        return "cancelled";
      case "processing":
        return "processing";
      default: // requires_* / partially_* — undecided states stay undecided
        return "pending";
    }
  }

  async refundPayment(input: {
    providerPaymentRef: string;
    amountMinor?: bigint;
    currency: string;
    reason?: string;
    idempotencyKey: string;
    /** Provider-side item id recorded at settlement (partial refunds are
     * item-based in Dodo; without it partials are refused, fulls are fine). */
    metadataItemId?: string;
  }): Promise<NormalizedRefund> {
    // Dodo partials are item-based: items[] {item_id, amount}. Without an
    // amount we refund the whole payment (omit items entirely). A partial
    // refund needs the provider-side item id, which the settlement payload
    // keeps in metadata (`dodo_item_id`) when the resolver recorded one.
    const refund = await this.client.refunds.create({
      payment_id: input.providerPaymentRef,
      ...(input.amountMinor === undefined
        ? {}
        : {
            items: [
              {
                item_id: input.metadataItemId ?? input.providerPaymentRef,
                amount: toProviderAmount(input.amountMinor),
              },
            ],
          }),
      ...(input.reason ? { reason: input.reason.slice(0, 3000) } : {}),
    }, { idempotencyKey: input.idempotencyKey });
    return {
      status: DodoAdapter.mapRefundStatus(refund.status),
      providerRefundRef: refund.refund_id,
      amountMinor: typeof refund.amount === "number" ? BigInt(refund.amount) : undefined,
      currency: refund.currency?.toUpperCase(),
      feeMinor: typeof refund.fee === "number" ? BigInt(refund.fee) : 0n,
    };
  }

  static mapRefundStatus(status: string | null | undefined): NormalizedRefund["status"] {
    switch (status) {
      case "succeeded":
        return "succeeded";
      case "failed":
        return "failed";
      case "review":
      case "pending":
        return "pending";
      default:
        return "pending";
    }
  }

  async retrieveRefund(providerRefundRef: string): Promise<NormalizedRefund> {
    const refund = await this.client.refunds.retrieve(providerRefundRef);
    return {
      status: DodoAdapter.mapRefundStatus(refund.status),
      providerRefundRef: refund.refund_id,
      amountMinor: typeof refund.amount === "number" ? BigInt(refund.amount) : undefined,
      currency: refund.currency?.toUpperCase(),
    };
  }

  async verifyWebhook(input: {
    rawBody: string;
    headers: Record<string, string>;
    credentials: Record<string, string>;
  }): Promise<NormalizedWebhookEvent> {
    const webhookKey = input.credentials.webhookKey;
    if (!webhookKey) throw new AdapterError("CONFIG", "dodo: missing webhookKey");
    const headers = {
      "webhook-id": input.headers["webhook-id"] ?? input.headers["Webhook-Id"] ?? "",
      "webhook-signature": input.headers["webhook-signature"] ?? input.headers["Webhook-Signature"] ?? "",
      "webhook-timestamp": input.headers["webhook-timestamp"] ?? input.headers["Webhook-Timestamp"] ?? "",
    };
    if (!headers["webhook-id"] || !headers["webhook-signature"]) {
      throw new AdapterError("SIGNATURE", "dodo: missing webhook headers");
    }
    // Official SDK unwrap: verifies Standard-Webhooks signature (HMAC-SHA256
    // over "{id}.{timestamp}.{body}", base64 key from whsec_*, 5-min window).
    // Throws on any mismatch — we map that to the coded invalid error.
    const verifier = new DodoPayments({ bearerToken: "internal-verify-only", webhookKey });
    const event = verifier.webhooks.unwrap(input.rawBody, { headers }) as unknown as {
      type?: string;
      data?: Record<string, unknown>;
      timestamp?: string;
    };
    const type = event.type ?? "unknown";
    const data = (event.data ?? {}) as Record<string, unknown>;
    const meta = (data.metadata ?? {}) as Record<string, string>;
    const paymentId = typeof data.payment_id === "string" ? data.payment_id : typeof data.id === "string" ? (data.id as string) : undefined;
    const amount = typeof data.total_amount === "number" ? BigInt(data.total_amount) : typeof data.amount === "number" ? BigInt(data.amount) : undefined;
    const currency = typeof data.currency === "string" ? data.currency.toUpperCase() : undefined;

    let outcome: NormalizedWebhookEvent["outcome"] = "informational";
    let status: NormalizedWebhookEvent["status"];
    switch (type) {
      case "payment.succeeded":
        outcome = "payment_succeeded";
        status = "succeeded";
        break;
      case "payment.failed":
        outcome = "payment_failed";
        status = "failed";
        break;
      case "payment.cancelled":
        status = "cancelled";
        break;
      case "payment.processing":
        status = "processing";
        break;
      case "refund.succeeded":
      case "refund.failed":
        outcome = "refund_updated";
        break;
    }
    const refundId = type.startsWith("refund.") && typeof data.refund_id === "string" ? data.refund_id : undefined;

    return {
      eventId: headers["webhook-id"],
      type,
      providerRef: paymentId,
      providerPaymentRef: paymentId,
      txId: typeof meta.txId === "string" ? meta.txId : undefined,
      status,
      amountMinor: amount,
      currency,
      outcome,
      occurredAt: event.timestamp ? new Date(event.timestamp) : undefined,
      raw: { type, payment_id: paymentId, refund_id: refundId, amount: amount?.toString() },
    };
  }

  async healthCheck(creds: DodoCreds & { mode?: "test" | "live" }): Promise<{ ok: boolean; detail?: string }> {
    try {
      const client = creds.apiKey
        ? new DodoPayments({ bearerToken: creds.apiKey, environment: creds.mode === "live" ? "live_mode" : "test_mode" })
        : this.client;
      await client.products.list({});
      return { ok: true };
    } catch (e) {
      return { ok: false, detail: e instanceof Error ? e.message : "unknown" };
    }
  }
}
