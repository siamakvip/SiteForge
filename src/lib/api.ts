import { NextResponse } from "next/server";
import { QuotaExceededError } from "@/modules/ai-gateway/quota";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function bad(message: string, status = 400, code?: string) {
  return NextResponse.json(
    code ? { error: message, code } : { error: message },
    { status }
  );
}

const STATUS_BY_ERROR: Record<string, number> = {
  SITE_NOT_FOUND: 404,
  SITE_HAS_NO_SPEC: 409,
  PLAN_NOT_FOUND: 404,
  PLAN_NOT_PENDING: 409,
  PENDING_PLAN_EXISTS: 409,
  CONTENT_TYPE_NOT_FOUND: 404,
  INVALID_DIFF: 400,
  INVALID_INTAKE: 400,
  SITES_LIMIT_REACHED: 403,
  BUILD_IN_PROGRESS: 409,
  PLAN_IN_PROGRESS: 409,
  BUILD_NOT_ALLOWED: 403,
  // Management essentials (soft delete + per-user limits)
  SITE_DELETED: 409,
  SITE_NOT_DELETED: 400,
  INVALID_LIMIT: 400,
  VERSION_NOT_FOUND: 404,
  USER_NOT_FOUND: 404,
  // Upload pipeline (Phase 0)
  UPLOAD_TYPE_NOT_ALLOWED: 415,
  UPLOAD_TOO_LARGE: 413,
  UPLOAD_EMPTY: 400,
  UPLOAD_LIMIT_REACHED: 409,
  TICKET_NOT_FOUND: 404,
  INVALID_TICKET_STATUS: 400,
  TICKET_JOB_NOT_FOUND: 404,
  // Real AI output could not be parsed into a valid spec/diff.
  AI_OUTPUT_INVALID: 502,
  // Mock kill-switch active and no real AI provider configured (Phase 0).
  AI_MOCK_DISABLED: 503,
  // Real provider configured but the call failed while the kill-switch is on
  // (provider outage/5xx). Retried at the job level with backoff.
  AI_PROVIDER_FAILED: 502,
  // Spec version lock (Phase 2): a ChangePlan is PENDING — content-manager
  // saves and version restores must wait until it is applied/discarded,
  // otherwise the plan's ops (computed against the older spec) would clobber
  // them silently at apply time.
  PENDING_PLAN_LOCK: 409,
  // Widget instances dashboard (roadmap V4 — zero-token widget management)
  SITE_HAS_NO_BLUEPRINT: 409,
  UNKNOWN_WIDGET: 400,
  UNKNOWN_PAGE: 400,
  WIDGET_INSTANCE_NOT_FOUND: 404,
  // Media pipeline (Phase 2)
  MEDIA_TYPE_NOT_ALLOWED: 415,
  MEDIA_TOO_LARGE: 413,
  MEDIA_EMPTY: 400,
  // Advanced archive (roadmap V7)
  MEDIA_ASSET_NOT_FOUND: 404,
  MEDIA_IN_USE: 409,
  MEDIA_NOT_DELETABLE: 409,
  MEDIA_INVALID_META: 400,
  // Publishing + custom domains (Phase 4)
  SITE_NOT_READY: 409,
  // ENGINE-PIVOT P4: the VERIFY gate — a FAILED bundle version can't publish
  PUBLISH_BLOCKED_VERIFY: 403,
  INVALID_DOMAIN: 400,
  DOMAIN_LIMIT_REACHED: 409,
  DOMAIN_TAKEN: 409,
  DOMAIN_NOT_FOUND: 404,
  INVALID_PAYLOAD: 400,
  SUBMISSION_NOT_FOUND: 404,
  REPORT_NOT_FOUND: 404,
  // Real payments (Phase 4)
  PAYMENT_NOT_CONFIGURED: 503,
  PAYMENT_GATEWAY_ERROR: 502,
  // Domain Management System (Domain Core) — spec §4 coded failures.
  DOMAINS_DISABLED: 503,
  DOMAINS_PROVIDER_UNKNOWN: 503,
  DOMAINS_NOT_CONFIGURED: 503,
  DOMAINS_FORBIDDEN: 403,
  DOMAIN_INVALID: 400,
  DOMAIN_EMPTY: 400,
  DOMAIN_NEEDS_TLD: 400,
  DOMAIN_TOO_LONG: 400,
  DOMAIN_TLD_INVALID: 400,
  DOMAIN_TLD_UNSUPPORTED: 400,
  DOMAIN_AVAILABILITY_UNKNOWN: 502,
  DOMAIN_PREMIUM_UNSUPPORTED: 400,
  DOMAIN_PRICE_UNAVAILABLE: 502,
  DOMAIN_YEARS_INVALID: 400,
  DOMAIN_TERMS_REQUIRED: 400,
  DOMAIN_ORDER_DUPLICATE: 409,
  DOMAIN_ORDER_NOT_FOUND: 404,
  DOMAIN_NOT_RENEWABLE: 409,
  DOMAIN_RENEW_UNSUPPORTED: 400,
  DOMAIN_NS_UNSUPPORTED: 400,
  DOMAIN_AUTORENEW_UNSUPPORTED: 400,
  DOMAIN_AUTORENEW_NO_FINANCING: 409,
  DOMAIN_CONTACT_VERIFICATION_UNSUPPORTED: 501,
  NAMESERVERS_INVALID: 400,
  CONTACT_INVALID: 400,
  CONTACT_EMAIL_INVALID: 400,
  CONTACT_COUNTRY_INVALID: 400,
  CONTACT_PHONE_INVALID: 400,
  DOMAIN_CHECKOUT_FAILED: 502,
  // Finance Core (v2 billing) — coded failures (spec §6/§14).
  FIN_FORBIDDEN: 403,
  FIN_NOT_FOUND: 404,
  FIN_ORDER_NOT_FOUND: 404,
  FIN_INVOICE_NOT_FOUND: 404,
  FIN_QUOTE_NOT_FOUND: 404,
  FIN_TXN_NOT_FOUND: 404,
  FIN_RESERVATION_NOT_FOUND: 404,
  FIN_PRICE_NOT_FOUND: 404,
  FIN_PRODUCT_NOT_FOUND: 404,
  FIN_USER_NOT_FOUND: 404,
  FIN_ITEMS_INVALID: 400,
  FIN_AMOUNT_INVALID: 400,
  FIN_METHOD_INVALID: 400,
  FIN_SPLIT_INVALID: 400,
  FIN_ORDER_ALREADY_PAID: 409,
  FIN_ORDER_NOT_PAYABLE: 409,
  FIN_CHECKOUT_PENDING: 409,
  FIN_PAYMENT_ALREADY_SETTLED: 409,
  FIN_RESERVATION_STATUS: 409,
  FIN_TXN_NOT_SETTLED: 409,
  FIN_INVOICE_IMMUTABLE: 409,
  FIN_TRANSITION_INVALID: 409,
  FIN_WALLET_INSUFFICIENT_FUNDS: 402,
  FIN_WALLET_INVALID: 400,
  FIN_ADJUST_REASON_REQUIRED: 400,
  FIN_RECON_NOTE_REQUIRED: 400,
  FIN_RECON_INVALID: 400,
  FIN_EVENT_INVALID: 400,
  FIN_PROVIDER_NOT_CONFIGURED: 503,
  FIN_PROVIDER_UNKNOWN: 503,
  FIN_PROVIDER_DISABLED: 503,
  FIN_PROVIDER_FAILED: 502,
  FIN_CURRENCY_UNSUPPORTED: 400,
  FIN_CURRENCY_UNKNOWN: 400,
  FIN_CURRENCY_MIX: 400,
  FIN_AMOUNT_MISMATCH: 409,
  FIN_REFUND_EXCEEDS_PAID: 409,
  FIN_WEBHOOK_INVALID_SIGNATURE: 400,
  FIN_TEST_ADAPTER_REFUSED: 403,
  FIN_TXN_INVALID: 400,
  FIN_PROVIDER_INVALID: 400,
  FIN_WALLET_TOPUP_SOURCE: 400,
  FIN_QUANTITY_INVALID: 400,
  FIN_DISCOUNT_INVALID: 400,
  FIN_TAX_RATE_INVALID: 400,
  FIN_QUOTE_STATUS: 400,
  // AI support agent (modules/support) — interactive chat, so quota stops are
  // hard and mapped to client-recognized codes (upgrade → /dashboard/billing).
  SUPPORT_DISABLED: 503,
  SUPPORT_RATE_LIMITED: 429,
  SUPPORT_QUOTA_MESSAGES: 402,
  SUPPORT_QUOTA_TOKENS: 402,
  SUPPORT_LOCKED: 403,
  SUPPORT_MODEL_FAILED: 502,
  CONVERSATION_NOT_ACTIVE: 409,
  // Growth & Offers Engine (modules/growth).
  GROWTH_INVALID: 400,
  GROWTH_RANGE_INVALID: 400,
  GROWTH_INVALID_RULES: 400,
  GROWTH_PLACEMENT_UNKNOWN: 400,
  GROWTH_EVENT_INVALID: 400,
  GROWTH_PRODUCT_MISSING: 400,
  GROWTH_OFFER_NOT_FOUND: 404,
  GROWTH_SEGMENT_NOT_FOUND: 404,
  GROWTH_CAMPAIGN_NOT_FOUND: 404,
  GROWTH_EVENT_NOT_FOUND: 404,
  GROWTH_USER_NOT_FOUND: 404,
  GROWTH_SLUG_TAKEN: 409,
  GROWTH_SEGMENT_SYSTEM: 409,
  GROWTH_CAMPAIGN_TRANSITION: 409,
  GROWTH_OFFER_HAS_EVENTS: 409,
  GROWTH_OFFER_ARCHIVED_CONFLICT: 409,
  GROWTH_RATE_LIMITED: 429,
  // Growth promotions (0.18.0) — order-creation rejections carry the reason
  // in `detail` (code_not_found / min_subtotal / cap_total / …).
  GROWTH_PROMO_INVALID: 400,
  GROWTH_PROMO_CODE_INVALID: 400,
  GROWTH_PROMO_NOT_FOUND: 404,
  GROWTH_PROMO_SLUG_TAKEN: 409,
  GROWTH_PROMO_HAS_REDEMPTIONS: 409,
  GROWTH_PROMO_ARCHIVED_CONFLICT: 409,
};

/** Bilingual-safe English fallback — the only message unknown errors may show. */
const GENERIC_ERROR = "Something went wrong. Please try again.";

/**
 * Map service-layer errors to HTTP responses (402 for quota, 502 for invalid
 * AI output, etc.).
 *
 * Coded errors keep their messages (they are stable machine codes consumed by
 * client components). ANY other error is logged server-side and reduced to the
 * generic fallback — raw internals (JSON parse messages, stack text, driver
 * errors) must never leak to end users.
 */
export function errorResponse(e: unknown): NextResponse {
  if (e instanceof QuotaExceededError) {
    return NextResponse.json(
      { code: "QUOTA_EXCEEDED", error: e.message, used: e.used, quota: e.quota },
      { status: 402 }
    );
  }
  if (e instanceof Error) {
    const maybeCode = (e as unknown as { code?: unknown }).code;
    const code = typeof maybeCode === "string" ? maybeCode : e.message;
    const status = STATUS_BY_ERROR[code];
    if (status) {
      // Plain coded errors carry message === code (existing client contract);
      // AiOutputInvalidError carries a friendly message + its code.
      const body: Record<string, unknown> = { error: e.message, code };
      // Admin validation errors carry per-field messages for form rendering.
      const fieldErrors = (e as unknown as { fieldErrors?: unknown }).fieldErrors;
      if (fieldErrors && typeof fieldErrors === "object") body.fieldErrors = fieldErrors;
      // Support rate limiting carries the exact moment the window frees up.
      const retryAfter = (e as unknown as { retryAfterSeconds?: unknown }).retryAfterSeconds;
      if (typeof retryAfter === "number") {
        body.retryAfterSeconds = Math.ceil(retryAfter);
        body.error = `Support rate limit reached — try again in about ${Math.ceil(retryAfter / 60)} minute(s).`;
      }
      return NextResponse.json(body, { status });
    }
  }
  console.error("[api] Unhandled server error:", e);
  return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
}
