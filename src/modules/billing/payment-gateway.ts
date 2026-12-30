// Phase 4 (roadmap): real payments behind the SAME billing flow — a provider
// switch in admin settings selects the implementation:
//
//   "mock"     → instant fake checkout (previous behavior; dev/sandbox)
//   "zarinpal" → real Iranian gateway (v4 REST: request → StartPay → callback
//                → verify). Sandbox toggle for safe testing.
//
// We never invent an exchange rate: when zarinpal is selected but
// zarinpalMerchantId or rialPerUsd is missing, checkout fails with
// PAYMENT_NOT_CONFIGURED instead of guessing. The HTTP boundary is injected
// (fetchFn) so unit tests run without network.

import { db } from "@/lib/db";
import { getSystemSettings } from "@/modules/ai-gateway/config";
import {
  activateSubscription,
  getPlanBySlug,
  mockCheckout,
  type CheckoutResult,
} from "@/modules/billing/billing-service";

export class PaymentGatewayError extends Error {
  code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

export type CheckoutStart =
  | { mode: "instant"; result: CheckoutResult }
  | { mode: "redirect"; redirectUrl: string; paymentId: string };

type FetchFn = typeof fetch;

function zarinpalBase(sandbox: boolean): string {
  return sandbox ? "https://sandbox.zarinpal.com" : "https://payment.zarinpal.com";
}

/** Absolute platform URL required for the gateway callback. */
export function publicBaseUrl(): string {
  const v = (process.env.PUBLIC_BASE_URL ?? "").trim().replace(/\/+$/, "");
  if (!v) throw new PaymentGatewayError("PAYMENT_NOT_CONFIGURED");
  return v;
}

export function rialAmountFor(priceUsdCents: number, rialPerUsd: number): number {
  return Math.round((priceUsdCents / 100) * rialPerUsd);
}

// ---- Zarinpal v4 response parsing (pure, unit-tested) ----

export function parseRequestResponse(json: unknown): { authority: string } | { error: string } {
  const body = (json ?? {}) as { data?: { code?: number; authority?: string; message?: string; errors?: unknown } };
  if (body.data && body.data.code === 100 && typeof body.data.authority === "string" && body.data.authority.length > 0) {
    return { authority: body.data.authority };
  }
  return { error: body.data?.message ?? "GATEWAY_REJECTED" };
}

export function parseVerifyResponse(json: unknown): { refId: string } | { error: string } {
  const body = (json ?? {}) as { data?: { code?: number; ref_id?: number | string; message?: string } };
  // 100 = verified now, 101 = already verified (double callback is fine)
  if (body.data && (body.data.code === 100 || body.data.code === 101)) {
    const ref = body.data.ref_id;
    return { refId: ref != null ? String(ref) : "" };
  }
  return { error: body.data?.message ?? "VERIFY_REJECTED" };
}

// ---- Checkout start ----

export async function startCheckout(
  userId: string,
  planSlug: string,
  fetchFn: typeof fetch = fetch
): Promise<CheckoutStart> {
  const settings = await getSystemSettings();
  const provider = settings?.paymentProvider === "zarinpal" ? "zarinpal" : "mock";

  if (provider === "mock") {
    return { mode: "instant", result: await mockCheckout(userId, planSlug) };
  }

  // ---- Zarinpal ----
  const plan = await getPlanBySlug(planSlug);
  if (!plan || !plan.active) throw new PaymentGatewayError("PLAN_NOT_FOUND");

  const merchant = settings?.zarinpalMerchantId?.trim();
  const rate = settings?.rialPerUsd;
  if (!merchant || !rate || rate <= 0) throw new PaymentGatewayError("PAYMENT_NOT_CONFIGURED");

  const amount = rialAmountFor(plan.priceUsd, rate);
  if (amount <= 0) throw new PaymentGatewayError("PAYMENT_NOT_CONFIGURED");

  const base = zarinpalBase(settings?.zarinpalSandbox ?? true);
  let json: unknown = null;
  try {
    const res = await fetchFn(`${base}/pg/v4/payment/request.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        merchant_id: merchant,
        amount,
        callback_url: `${publicBaseUrl()}/api/billing/callback`,
        description: `SiteForge plan: ${plan.name}`,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch (e) {
    void e;
    throw new PaymentGatewayError("PAYMENT_GATEWAY_ERROR");
  }

  const parsed = parseRequestResponse(json);
  if (!("authority" in parsed)) throw new PaymentGatewayError("PAYMENT_GATEWAY_ERROR");

  const payment = await db.payment.create({
    data: {
      userId,
      planId: plan.id,
      amountUsd: plan.priceUsd,
      provider: "ZARINPAL",
      status: "PENDING",
      providerRef: parsed.authority,
    },
    select: { id: true },
  });

  return { mode: "redirect", redirectUrl: `${base}/pg/StartPay/${parsed.authority}`, paymentId: payment.id };
}

// ---- Callback verification ----

/**
 * Verify a returning gateway callback and activate the plan on success.
 * Idempotent: a PAID payment returns "ok" again instead of double-activating.
 */
export async function verifyCallback(
  authority: string,
  fetchFn: typeof fetch = fetch
): Promise<"ok" | "failed"> {
  const payment = await db.payment.findFirst({
    where: { providerRef: authority, provider: "ZARINPAL" },
    orderBy: { createdAt: "desc" },
    include: { plan: true },
  });
  if (!payment) return "failed";
  if (payment.status === "PAID") return "ok";

  const settings = await getSystemSettings();
  const merchant = settings?.zarinpalMerchantId?.trim();
  const rate = settings?.rialPerUsd;
  if (!merchant || !rate || rate <= 0) {
    await db.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
    return "failed";
  }

  const base = zarinpalBase(settings?.zarinpalSandbox ?? true);
  const amount = rialAmountFor(payment.amountUsd, rate);

  let json: unknown = null;
  try {
    const res = await fetchFn(`${base}/pg/v4/payment/verify.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ merchant_id: merchant, authority, amount }),
      signal: AbortSignal.timeout(20_000),
    });
    json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch (e) {
    void e;
    await db.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
    return "failed";
  }

  const parsed = parseVerifyResponse(json);
  if (!("refId" in parsed)) {
    await db.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
    return "failed";
  }

  await db.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "PAID", receiptRef: parsed.refId || null },
    });
    await activateSubscription(tx, payment.userId, payment.planId);
  });
  return "ok";
}

/** Owner action: cancel the current subscription (renewal = new purchase). */
export async function cancelActiveSubscription(userId: string): Promise<boolean> {
  const sub = await db.subscription.findFirst({
    where: { userId, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  if (!sub) return false;
  await db.subscription.update({ where: { id: sub.id }, data: { status: "CANCELED" } });
  return true;
}

// ---- Domain order checkout (Domain Management System — spec §7) ----
//
// Domain Core never talks to a gateway directly: it calls startDomainCheckout
// / settleDomainCheckout HERE (Billing Core owns every gateway interaction).
// The DomainOrder row carries its own financial snapshot (salePriceUsdCents,
// gatewayAmount, providerRef/receiptRef) — the plan-centric Payment table is
// untouched. "mock" provider = the SAME dev/sandbox instant-settle semantics
// plan checkout has (admin-controlled switch, never a product feature).

export type DomainCheckoutStart =
  | { mode: "instant"; orderId: string }
  | { mode: "redirect"; orderId: string; redirectUrl: string };

export async function startDomainCheckout(
  orderId: string,
  userId: string,
  fetchFn: typeof fetch = fetch
): Promise<DomainCheckoutStart> {
  const order = await db.domainOrder.findUnique({ where: { id: orderId } });
  if (!order) throw new PaymentGatewayError("DOMAIN_ORDER_NOT_FOUND");
  if (order.ownerId !== userId) throw new PaymentGatewayError("DOMAINS_FORBIDDEN");
  if (order.status !== "PENDING_PAYMENT") return { mode: "instant", orderId };

  const settings = await getSystemSettings();
  const provider = settings?.paymentProvider === "zarinpal" ? "zarinpal" : "mock";

  if (provider === "mock") {
    // Dev/sandbox instant settle — same semantics as plan mock checkout.
    // NOTE: status intentionally stays PENDING_PAYMENT here; the caller runs
    // confirmOrderPaid() which flips it to PAID AND enqueues the registrar
    // job (the gateway-callback path does exactly the same). Marking PAID
    // directly would leave a paid order with NO registration job.
    await db.domainOrder.update({
      where: { id: order.id },
      data: { receiptRef: "MOCK" },
    });
    return { mode: "instant", orderId };
  }

  const merchant = settings?.zarinpalMerchantId?.trim();
  const rate = settings?.rialPerUsd;
  if (!merchant || !rate || rate <= 0) throw new PaymentGatewayError("PAYMENT_NOT_CONFIGURED");

  const amount = rialAmountFor(order.salePriceUsdCents, rate);
  if (amount <= 0) throw new PaymentGatewayError("PAYMENT_NOT_CONFIGURED");

  const base = zarinpalBase(settings?.zarinpalSandbox ?? true);
  let json: unknown = null;
  try {
    const res = await fetchFn(`${base}/pg/v4/payment/request.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        merchant_id: merchant,
        amount,
        callback_url: `${publicBaseUrl()}/api/billing/domain-callback`,
        description: `SiteForge domain: ${order.name}`,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch (e) {
    void e;
    throw new PaymentGatewayError("PAYMENT_GATEWAY_ERROR");
  }

  const parsed = parseRequestResponse(json);
  if (!("authority" in parsed)) throw new PaymentGatewayError("PAYMENT_GATEWAY_ERROR");

  await db.domainOrder.update({
    where: { id: order.id },
    data: { providerRef: parsed.authority, gatewayAmount: amount },
  });
  return { mode: "redirect", redirectUrl: `${base}/pg/StartPay/${parsed.authority}`, orderId: order.id };
}

/**
 * Verify a domain-order gateway callback. Idempotent like verifyCallback:
 * an order that already left PENDING_PAYMENT returns ok without side effects.
 * On success ONLY receiptRef is written — confirmOrderPaid (Domain Core)
 * flips the status and enqueues the registrar job.
 */
export async function settleDomainCheckout(
  authority: string,
  fetchFn: typeof fetch = fetch
): Promise<{ ok: boolean; orderId?: string }> {
  const order = await db.domainOrder.findFirst({
    where: { providerRef: authority },
    orderBy: { createdAt: "desc" },
  });
  if (!order) return { ok: false };
  if (order.status !== "PENDING_PAYMENT") return { ok: true, orderId: order.id };

  const settings = await getSystemSettings();
  const merchant = settings?.zarinpalMerchantId?.trim();
  if (!merchant || !order.gatewayAmount) throw new PaymentGatewayError("PAYMENT_NOT_CONFIGURED");

  const base = zarinpalBase(settings?.zarinpalSandbox ?? true);
  let json: unknown = null;
  try {
    const res = await fetchFn(`${base}/pg/v4/payment/verify.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ merchant_id: merchant, authority, amount: order.gatewayAmount }),
      signal: AbortSignal.timeout(20_000),
    });
    json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch (e) {
    void e;
    return { ok: false, orderId: order.id };
  }

  const parsed = parseVerifyResponse(json);
  if (!("refId" in parsed)) return { ok: false, orderId: order.id };

  await db.domainOrder.update({
    where: { id: order.id },
    data: { receiptRef: parsed.refId || null },
  });
  return { ok: true, orderId: order.id };
}
