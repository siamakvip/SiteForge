// TEST/DEV-ONLY mock adapter — instant checkout with a deterministic outcome.
//
// HARD GUARD: this adapter is registered ONLY when BOTH hold:
//   FINANCE_TEST_ADAPTER=1  AND  NODE_ENV !== "production"
// and `activateMockAdapter()` REFUSES with FIN_TEST_ADAPTER_REFUSED otherwise.
// It exists to exercise the money pipeline end-to-end (e2e harness, local dev)
// — it is never shipped as a "real" capability (spec §16: no mock pretending
// to be operational).

import {
  AdapterError,
  type NormalizedCheckout,
  type NormalizedPayment,
  type NormalizedRefund,
  type NormalizedWebhookEvent,
  type PaymentAdapter,
  type PaymentCapabilities,
} from "../types";

export type MockOutcome = "succeed" | "fail" | "pending";

const inMemoryStatus = new Map<string, { status: NormalizedPayment["status"]; amountMinor?: bigint; currency?: string }>();

/** Dev/e2e scripting: set the outcome a checkout attempt will produce. */
export function scriptMockOutcome(providerRef: string, outcome: MockOutcome): void {
  inMemoryStatus.set(providerRef, {
    status: outcome === "succeed" ? "succeeded" : outcome === "fail" ? "failed" : "processing",
  });
}

export function resetMockScripting(): void {
  inMemoryStatus.clear();
}

export class MockAdapter implements PaymentAdapter {
  readonly providerKey = "mock";
  readonly capabilities: PaymentCapabilities = {
    refund: true,
    partialRefund: true,
    capture: false,
    hostedCheckout: true,
    retrieve: true,
  };

  constructor(private baseUrl: string) {}

  getSupportedCurrencies(): string[] {
    return ["USD", "EUR", "IRR"];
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
    const providerRef = `mock_${input.txId}`;
    if (!inMemoryStatus.has(providerRef)) inMemoryStatus.set(providerRef, { status: "pending" });
    // Dev-only decision page (clearly labelled) — POST confirm drives settle.
    return {
      providerRef,
      redirectUrl: `${this.baseUrl}/api/billing/v2/mock/checkout?tx=${encodeURIComponent(input.txId)}&amount=${input.amountMinor.toString()}&currency=${input.currency}&order=${encodeURIComponent(input.orderNumber)}`,
      raw: { mock: true },
    };
  }

  async retrievePayment(providerRef: string): Promise<NormalizedPayment> {
    const s = inMemoryStatus.get(providerRef);
    if (!s) return { status: "pending" };
    return {
      status: s.status,
      providerPaymentRef: providerRef,
      ...(s.status === "succeeded" && s.amountMinor !== undefined ? { paidAmountMinor: s.amountMinor, currency: s.currency } : {}),
    };
  }

  async refundPayment(input: {
    providerPaymentRef: string;
    amountMinor?: bigint;
    currency: string;
    reason?: string;
    idempotencyKey: string;
  }): Promise<NormalizedRefund> {
    return {
      status: "succeeded",
      providerRefundRef: `mockrf_${input.idempotencyKey}`,
      amountMinor: input.amountMinor,
      currency: input.currency,
    };
  }

  async retrieveRefund(providerRefundRef: string): Promise<NormalizedRefund> {
    return { status: "succeeded", providerRefundRef };
  }

  async verifyWebhook(input: {
    rawBody: string;
    headers: Record<string, string>;
    credentials: Record<string, string>;
  }): Promise<NormalizedWebhookEvent> {
    // The mock has no webhook secret to trust — signature-less events are
    // accepted ONLY because the whole adapter is dev-gated. Production never
    // reaches this code (registry refuses).
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(input.rawBody) as Record<string, unknown>;
    } catch {
      throw new AdapterError("SIGNATURE", "mock: invalid JSON body");
    }
    const outcome = parsed.outcome as string | undefined;
    return {
      eventId: String(parsed.eventId ?? `mockevt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`),
      type: String(parsed.type ?? "mock.payment"),
      providerRef: typeof parsed.providerRef === "string" ? parsed.providerRef : undefined,
      txId: typeof parsed.txId === "string" ? parsed.txId : undefined,
      status: outcome === "succeed" ? "succeeded" : outcome === "fail" ? "failed" : undefined,
      amountMinor: typeof parsed.amountMinor === "string" ? BigInt(parsed.amountMinor) : undefined,
      currency: typeof parsed.currency === "string" ? parsed.currency.toUpperCase() : undefined,
      outcome: outcome === "succeed" ? "payment_succeeded" : outcome === "fail" ? "payment_failed" : "informational",
      raw: parsed,
    };
  }
}

/** Guard used by the registry AND by the mock API route (defense in depth). */
export function assertMockAllowed(): void {
  if (process.env.NODE_ENV === "production") throw new AdapterError("REFUSED", "mock adapter refused in production");
  if (process.env.FINANCE_TEST_ADAPTER !== "1") throw new AdapterError("REFUSED", "mock adapter requires FINANCE_TEST_ADAPTER=1");
}
