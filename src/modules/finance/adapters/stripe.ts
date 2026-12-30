// Stripe adapter — official SDK (`stripe`, pinned major 23; the SDK pins its
// own API version). All Stripe shapes stay inside this file: Payment Core
// consumes only the Normalized* types (spec §6).
//
// Mapping (checked against docs.stripe.com on 2026-12-30):
//   session.status=complete + payment_status=paid           → succeeded
//   session.status=complete + payment_status=unpaid          → processing (async)
//   session.status=expired                                   → cancelled
//   session.status=open                                      → pending
//   Terminal success events: checkout.session.completed (paid),
//     checkout.session.async_payment_succeeded, payment_intent.succeeded.
//   Refund statuses: pending | succeeded | failed | canceled (provider exact).

import Stripe from "stripe";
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

const STRIPE_CURRENCIES = [
  "USD", "EUR", "GBP", "CHF", "CAD", "AUD", "NZD", "AED", "SAR", "QAR", "TRY",
  "CNY", "INR", "SGD", "HKD", "MYR", "IDR", "PHP", "THB", "NGN", "ZAR", "BRL",
  "MXN", "ARS", "JPY", "KRW", "VND", "CLP", "ISK", "UGX",
] as const;

export type StripeCreds = { apiKey: string; webhookSecret?: string };

export class StripeAdapter implements PaymentAdapter {
  readonly providerKey = "stripe";
  readonly capabilities: PaymentCapabilities = {
    refund: true,
    partialRefund: true,
    capture: true, // manual capture via payment_intent_data[capture_method]
    hostedCheckout: true,
    retrieve: true,
  };

  private client: Stripe;

  constructor(creds: StripeCreds) {
    if (!creds.apiKey) throw new AdapterError("AUTH", "stripe: missing apiKey");
    this.client = new Stripe(creds.apiKey);
  }

  getSupportedCurrencies(): string[] {
    return [...STRIPE_CURRENCIES];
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
    const session = await this.client.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: input.currency.toLowerCase(),
            unit_amount: toProviderAmount(input.amountMinor),
            product_data: { name: input.description.slice(0, 200) },
          },
        },
      ],
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      client_reference_id: input.orderNumber.slice(0, 200),
      customer_email: input.customerEmail || undefined,
      expires_at: Math.floor(Date.now() / 1000) + 24 * 3600,
      metadata: { txId: input.txId, orderId: input.orderId, ...input.metadata },
      payment_intent_data: { metadata: { txId: input.txId, orderId: input.orderId } },
    });
    return {
      providerRef: session.id,
      redirectUrl: session.url ?? "",
      expiresAt: session.expires_at ? new Date(session.expires_at * 1000) : undefined,
      raw: { id: session.id, url_present: Boolean(session.url), mode: session.mode },
    };
  }

  async retrievePayment(providerRef: string): Promise<NormalizedPayment> {
    const session = await this.client.checkout.sessions.retrieve(providerRef, {
      expand: ["payment_intent"],
    });
    const intent = session.payment_intent;
    const intentObj = typeof intent === "object" && intent !== null ? (intent as Stripe.PaymentIntent) : null;
    if (session.status === "expired") return { status: "cancelled", providerPaymentRef: typeof intent === "string" ? intent : intentObj?.id };
    if (session.payment_status === "paid") {
      return {
        status: "succeeded",
        providerPaymentRef: typeof intent === "string" ? intent : intentObj?.id,
        paidAmountMinor: BigInt(session.amount_total ?? 0),
        currency: session.currency?.toUpperCase(),
      };
    }
    if (session.status === "complete" && session.payment_status === "unpaid") {
      // Async payment method still settling — NEVER assume success or failure.
      return { status: "processing", providerPaymentRef: intentObj?.id ?? (typeof intent === "string" ? intent : undefined) };
    }
    if (intentObj && ["canceled"].includes(intentObj.status)) return { status: "cancelled", providerPaymentRef: intentObj.id };
    if (intentObj && intentObj.status === "succeeded") {
      return { status: "succeeded", providerPaymentRef: intentObj.id, paidAmountMinor: BigInt(intentObj.amount_received), currency: intentObj.currency?.toUpperCase() };
    }
    return { status: "pending" };
  }

  async refundPayment(input: {
    providerPaymentRef: string;
    amountMinor?: bigint;
    currency: string;
    reason?: string;
    idempotencyKey: string;
  }): Promise<NormalizedRefund> {
    const refund = await this.client.refunds.create(
      {
        payment_intent: input.providerPaymentRef,
        ...(input.amountMinor !== undefined ? { amount: toProviderAmount(input.amountMinor) } : {}),
        ...(input.reason ? { metadata: { reason: input.reason.slice(0, 400) } } : {}),
      },
      { idempotencyKey: input.idempotencyKey }
    );
    return {
      status: this.mapRefundStatus(refund.status ?? "pending"),
      providerRefundRef: refund.id,
      amountMinor: typeof refund.amount === "number" ? BigInt(refund.amount) : undefined,
      currency: refund.currency?.toUpperCase(),
    };
  }

  async retrieveRefund(providerRefundRef: string): Promise<NormalizedRefund> {
    const refund = await this.client.refunds.retrieve(providerRefundRef);
    return {
      status: this.mapRefundStatus(refund.status ?? "pending"),
      providerRefundRef: refund.id,
      amountMinor: typeof refund.amount === "number" ? BigInt(refund.amount) : undefined,
      currency: refund.currency?.toUpperCase(),
    };
  }

  private mapRefundStatus(status: string): NormalizedRefund["status"] {
    switch (status) {
      case "succeeded":
        return "succeeded";
      case "failed":
        return "failed";
      case "canceled":
        return "canceled";
      default:
        return "pending";
    }
  }

  async verifyWebhook(input: {
    rawBody: string;
    headers: Record<string, string>;
    credentials: Record<string, string>;
  }): Promise<NormalizedWebhookEvent> {
    const secret = input.credentials.webhookSecret;
    if (!secret) throw new AdapterError("CONFIG", "stripe: missing webhookSecret");
    const sigHeader =
      input.headers["stripe-signature"] ?? input.headers["Stripe-Signature"] ?? "";
    if (!sigHeader) throw new AdapterError("SIGNATURE", "stripe: missing signature header");

    // Official SDK verification — HMAC-SHA256 over "{t}.{raw_body}", 5-minute
    // tolerance enforced by constructEvent. Throws on ANY mismatch.
    const event = this.client.webhooks.constructEvent(input.rawBody, sigHeader, secret);

    const obj = (event.data?.object ?? {}) as unknown as Record<string, unknown>;
    const meta = (obj.metadata ?? {}) as Record<string, string>;
    const sessionId = typeof obj.id === "string" ? obj.id : undefined;
    const intentId =
      typeof obj.payment_intent === "string"
        ? obj.payment_intent
        : typeof (obj as { payment_intent?: { id?: string } }).payment_intent?.id === "string"
          ? (obj as { payment_intent: { id: string } }).payment_intent.id
          : undefined;
    const amount = typeof obj.amount === "number" ? BigInt(obj.amount) : typeof obj.amount_total === "number" ? BigInt(obj.amount_total) : undefined;
    const currency = typeof obj.currency === "string" ? obj.currency.toUpperCase() : undefined;

    let outcome: NormalizedWebhookEvent["outcome"] = "informational";
    let status: NormalizedWebhookEvent["status"];
    if (event.type === "checkout.session.completed") {
      const paymentStatus = (obj as { payment_status?: string }).payment_status;
      if (paymentStatus === "paid") {
        outcome = "payment_succeeded";
        status = "succeeded";
      } else if (paymentStatus === "no_payment_required") {
        outcome = "informational";
        status = "succeeded";
      } else {
        outcome = "informational"; // async: wait for async_payment_* events
        status = "processing";
      }
    } else if (event.type === "checkout.session.async_payment_succeeded") {
      outcome = "payment_succeeded";
      status = "succeeded";
    } else if (event.type === "checkout.session.async_payment_failed") {
      outcome = "payment_failed";
      status = "failed";
    } else if (event.type === "payment_intent.succeeded") {
      outcome = "payment_succeeded";
      status = "succeeded";
    } else if (event.type === "payment_intent.payment_failed") {
      outcome = "payment_failed";
      status = "failed";
    } else if (event.type === "charge.refunded") {
      outcome = "refund_updated";
    } else if (event.type === "charge.dispute.created") {
      outcome = "informational";
    }

    const refundId =
      event.type === "charge.refunded" && Array.isArray((obj as { refunds?: { data?: Array<{ id: string }> } }).refunds?.data)
        ? (obj as { refunds: { data: Array<{ id: string }> } }).refunds.data[0]?.id
        : undefined;

    return {
      eventId: event.id,
      type: event.type,
      providerRef: sessionId,
      providerPaymentRef: intentId,
      txId: typeof meta.txId === "string" ? meta.txId : undefined,
      status,
      amountMinor: amount,
      currency,
      outcome,
      occurredAt: new Date(event.created * 1000),
      raw: {
        id: event.id,
        type: event.type,
        object: { id: sessionId, payment_intent: intentId, amount_total: amount, refund: refundId },
      },
    };
  }

  async healthCheck(creds: StripeCreds): Promise<{ ok: boolean; detail?: string }> {
    try {
      const client = creds.apiKey ? new Stripe(creds.apiKey) : this.client;
      await client.balance.retrieve();
      return { ok: true };
    } catch (e) {
      return { ok: false, detail: e instanceof Error ? e.message : "unknown" };
    }
  }
}

/** Pure payload mapper (unit-tested WITHOUT network or SDK client). */
export function mapStripeEvent(
  parsed: { id: string; type: string; created: number; data: { object: Record<string, unknown> } }
): NormalizedWebhookEvent {
  // constructEvent is the security boundary — this mapper exercises ONLY the
  // classification logic on an ALREADY-VERIFIED event.
  return adapterRefine(parsed);
}

function adapterRefine(parsed: {
  id: string; type: string; created: number; data: { object: Record<string, unknown> };
}): NormalizedWebhookEvent {
  const obj = parsed.data?.object ?? {};
  const meta = (obj.metadata ?? {}) as Record<string, string>;
  const sessionId = typeof obj.id === "string" ? obj.id : undefined;
  const intentId =
    typeof obj.payment_intent === "string"
      ? obj.payment_intent
      : typeof (obj as { payment_intent?: { id?: string } }).payment_intent?.id === "string"
        ? (obj as { payment_intent: { id: string } }).payment_intent.id
        : undefined;
  const amount = typeof obj.amount === "number" ? BigInt(obj.amount) : typeof obj.amount_total === "number" ? BigInt(obj.amount_total) : undefined;
  const currency = typeof obj.currency === "string" ? obj.currency.toUpperCase() : undefined;
  let outcome: NormalizedWebhookEvent["outcome"] = "informational";
  let status: NormalizedWebhookEvent["status"];
  switch (parsed.type) {
    case "checkout.session.completed": {
      const ps = obj.payment_status;
      if (ps === "paid") {
        outcome = "payment_succeeded";
        status = "succeeded";
      } else if (ps === "no_payment_required") {
        status = "succeeded";
      } else {
        status = "processing";
      }
      break;
    }
    case "checkout.session.async_payment_succeeded":
    case "payment_intent.succeeded":
      outcome = "payment_succeeded";
      status = "succeeded";
      break;
    case "checkout.session.async_payment_failed":
    case "payment_intent.payment_failed":
      outcome = "payment_failed";
      status = "failed";
      break;
    case "charge.refunded":
      outcome = "refund_updated";
      break;
  }
  const refundId =
    parsed.type === "charge.refunded" && Array.isArray((obj as { refunds?: { data?: Array<{ id: string }> } }).refunds?.data)
      ? (obj as { refunds: { data: Array<{ id: string }> } }).refunds.data[0]?.id
      : undefined;
  return {
    eventId: parsed.id,
    type: parsed.type,
    providerRef: sessionId,
    providerPaymentRef: intentId,
    txId: typeof meta.txId === "string" ? meta.txId : undefined,
    status,
    amountMinor: amount,
    currency,
    outcome,
    occurredAt: new Date(parsed.created * 1000),
    raw: { id: parsed.id, type: parsed.type, object: { id: sessionId, payment_intent: intentId, refund: refundId } },
  };
}
