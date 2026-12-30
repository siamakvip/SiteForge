// Vercel Domains Registrar adapter — the phase-1 operational provider.
//
// API reference (re-verified against the CURRENT docs + OpenAPI spec on
// 2026-12-30, Production Readiness Audit):
//   https://vercel.com/docs/domains/registrar-api  (+ the 17 endpoint pages
//   under /docs/rest-api/domains-registrar/*, cross-checked against
//   https://vercel.com/openapi.json — exactly 19 operations under /v1/registrar)
//   base     https://api.vercel.com/v1/registrar
//   auth     Authorization: Bearer <token>  (env DOMAINS_VERCEL_TOKEN)
//   scope    optional team via DOMAINS_VERCEL_TEAM_ID (?teamId=…)
// Endpoints used here (exact current paths/methods):
//   POST /domains/search                          batch search (1–200 names)
//   GET  /tlds/supported                          supported TLD catalog
//   GET  /domains/{domain}/price                  per-domain price
//   GET  /domains/{domain}/contact-info/schema    TLD-specific contact fields
//   POST /domains/{domain}/buy                    purchase → { orderId, _links }
//   GET  /orders/{orderId}                        order status
//   POST /domains/{domain}/renew                  renewal
//   PATCH /domains/{domain}/auto-renew            auto-renew toggle → 204
//   PATCH /domains/{domain}/nameservers           NS update → 204
//   GET  /domains/{domain}/contact-verification   registrant email verification
//   GET  /domains/{domain}/auth-code              outbound transfer auth code
//   POST /domains/{domain}/transfer               transfer INTO Vercel
//   GET  /domains/{domain}/transfer               transfer status (by DOMAIN)
//
// Error codes are snake_case (error.code on 400s) + kebab-case order-level
// errors — matched here explicitly; legacy PascalCase kept as a fallback.
//
// Known real limitations (documented in docs/DOMAINS.md):
//   - NO sandbox/test mode; purchases bill a real payment method.
//   - NO cancel-order endpoint (zero DELETE methods in the OpenAPI spec).
//   - NO registrar "domain details" endpoint (order status reconciles instead).
//   - NO GET nameservers endpoint (write-only; echo our last submit).
//   - Prices are USD (dollars in the API; converted to cents here).
//   - Registrant email must be verified within 15 days or the domain goes on
//     clientHold; ICANN 60-day transfer locks apply after registration.

import {
  DomainAdapterError,
  type AdapterCapability,
  type AdapterErrorCode,
  type AdapterOpLogEntry,
  type AvailabilityResult,
  type DomainAdapter,
  type DomainContact,
  type DomainDetails,
  type DomainPricing,
  type RegistrationOutcome,
  type RegistrationStatus,
  type RegisterInput,
  type RenewOutcome,
  type TransferOutcome,
  type TransferStatus,
} from "../types";
import { redactContactDeep } from "../validation";

const DEFAULT_TIMEOUT_MS = 15_000;
const BASE_URL = "https://api.vercel.com/v1/registrar";

export type VercelAdapterDeps = {
  token: string;
  teamId?: string;
  baseUrl?: string;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
};

// ---------- defensive response helpers (the API shape is kept at arm's length) ----------

function pickNumber(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  // Prices may arrive as numeric strings ("13.00") per the price endpoints.
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return null;
}

function pickString(v: unknown): string | null {
  return typeof v === "string" && v.length > 0 ? v : null;
}

/** Vercel reports USD dollars; the platform standard is USD cents. */
export function dollarsToCents(v: unknown): number | null {
  const n = pickNumber(v);
  return n === null ? null : Math.round(n * 100);
}

type RawPriceShape = { register?: unknown; renew?: unknown; purchase?: unknown; premium?: unknown };

type RawPriceEndpointShape = { purchasePrice?: unknown; renewalPrice?: unknown; transferPrice?: unknown; premium?: unknown };

function extractPrice(raw: unknown): DomainPricing {
  const p = (raw ?? {}) as RawPriceShape;
  const registerUsdCents = dollarsToCents(p.register ?? p.purchase);
  const renewUsdCents = dollarsToCents(p.renew ?? p.register ?? p.purchase);
  return {
    registerUsdCents,
    renewUsdCents,
    premium: p.premium === true,
    currency: "USD",
  };
}

/** Per-domain price endpoint shape: { purchasePrice, renewalPrice, transferPrice }. */
function extractPriceEndpoint(raw: unknown): DomainPricing {
  const p = (raw ?? {}) as RawPriceEndpointShape;
  return {
    registerUsdCents: dollarsToCents(p.purchasePrice),
    renewUsdCents: dollarsToCents(p.renewalPrice),
    premium: p.premium === true,
    currency: "USD",
  };
}

function asArray(json: unknown): unknown[] {
  if (Array.isArray(json)) return json;
  if (json && typeof json === "object") {
    for (const key of ["results", "domains", "data", "items"]) {
      const v = (json as Record<string, unknown>)[key];
      if (Array.isArray(v)) return v;
    }
  }
  return [];
}

/** Map one raw search/availability entry to the adapter result type. */
export function mapAvailabilityEntry(raw: unknown, fallbackName: string): AvailabilityResult {
  const r = (raw ?? {}) as Record<string, unknown>;
  const name = pickString(r.domain ?? r.name) ?? fallbackName;
  const availableRaw = r.available;
  const premium = r.premium === true || (extractPrice(r.price).premium);
  const pricing = extractPrice(r.price ?? r.pricing);
  let status: AvailabilityResult["status"] = "Unknown";
  if (availableRaw === true) status = premium ? "Premium" : "Available";
  else if (availableRaw === false) status = "Taken";
  else if (r.registerable === true) status = "Available";
  else if (r.registerable === false) status = "Taken";
  if (r.supported === false) status = "Unsupported";
  // Price present + available → premium when the register price is unusually
  // flagged by the provider or explicitly marked.
  if ((status === "Available") && premium) status = "Premium";
  return { name: name.toLowerCase(), status, pricing: status === "Available" || status === "Premium" ? pricing : undefined };
}

export function mapOrderStatus(raw: unknown): RegistrationStatus {
  const r = (raw ?? {}) as Record<string, unknown>;
  const status = (pickString(r.status ?? r.state) ?? "").toLowerCase();
  const errorCode = pickString(r.errorCode ?? r.code) ?? undefined;
  const errorMessage = pickString(r.error ?? r.message) ?? undefined;
  const expiresRaw = pickString(r.expiresAt ?? r.expirationDate ?? r.expiry);
  const ns = Array.isArray(r.nameservers) ? r.nameservers.filter((x): x is string => typeof x === "string") : undefined;
  const expiresAt = expiresRaw ? new Date(expiresRaw) : undefined;

  if (["completed", "complete", "succeeded", "success", "active", "registered"].includes(status)) {
    return { kind: "completed", expiresAt: expiresAt ?? null, nameservers: ns };
  }
  if (["failed", "error", "rejected", "cancelled", "canceled", "refunded"].includes(status)) {
    return { kind: "failed", errorCode, errorMessage };
  }
  if (["pending", "processing", "submitted", "queued", "in_progress", "awaiting_verification"].includes(status) || status === "") {
    return { kind: "pending" };
  }
  return { kind: "unknown" };
}

// ---------- the adapter ----------

export function createVercelAdapter(deps: VercelAdapterDeps): DomainAdapter {
  const { token, teamId, timeoutMs = DEFAULT_TIMEOUT_MS } = deps;
  const baseUrl = (deps.baseUrl ?? BASE_URL).replace(/\/+$/, "");
  const fetchFn = deps.fetchFn ?? fetch;

  const opLog: AdapterOpLogEntry[] = [];

  function url(path: string, query?: Record<string, string>): string {
    const qs = new URLSearchParams({ ...(teamId ? { teamId } : {}), ...(query ?? {}) });
    const q = qs.toString();
    return `${baseUrl}${path}${q ? `?${q}` : ""}`;
  }

  async function call<T>(
    method: "GET" | "POST" | "PATCH",
    path: string,
    body?: unknown,
    query?: Record<string, string>
  ): Promise<T> {
    let res: Response;
    const endpoint = path;
    try {
      res = await fetchFn(url(path, query), {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
          Accept: "application/json",
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      throw new DomainAdapterError(
        /abort|timeout/i.test(msg) ? "TIMEOUT" : "PROVIDER_ERROR",
        `Vercel registrar unreachable: ${msg}`,
        { opLog: [{ endpoint, method, request: redactContactDeep(body) }] }
      );
    }

    const json = (await res.json().catch(() => null)) as unknown;

    if (res.status === 429) {
      throw new DomainAdapterError("RATE_LIMITED", "Vercel registrar rate limit hit", {
        opLog: [{ endpoint, method, httpStatus: 429, response: json }],
      });
    }
    if (res.status === 401 || res.status === 403) {
      throw new DomainAdapterError("AUTH", "Vercel registrar token rejected", {
        opLog: [{ endpoint, method, httpStatus: res.status, response: json }],
      });
    }
    if (res.status === 404) {
      throw new DomainAdapterError("NOT_FOUND", `Vercel registrar resource not found: ${endpoint}`, {
        opLog: [{ endpoint, method, httpStatus: 404, request: redactContactDeep(body), response: json }],
        retryable: false,
      });
    }

    if (!res.ok) {
      const errObj = ((json ?? {}) as Record<string, unknown>);
      const errCode = pickString(errObj?.error ? (errObj.error as Record<string, unknown>).code : errObj.code);
      // Map the DOCUMENTED (snake_case) purchase/renew error codes to precise
      // adapter codes. PascalCase kept as a legacy fallback. Without exact
      // mapping a deterministic 400 would be misclassified as retryable-ish
      // PROVIDER_ERROR and a paid order could strand in PAID (audit B2).
      const DETERMINISTIC_400: Record<string, AdapterErrorCode> = {
        domain_not_available: "UNAVAILABLE",
        DomainNotAvailable: "UNAVAILABLE",
        expected_price_mismatch: "PRICE_CHANGED",
        ExpectedPriceMismatch: "PRICE_CHANGED",
        order_too_expensive: "PRICE_CHANGED",
        price_mismatch: "PRICE_CHANGED",
        price_change: "PRICE_CHANGED",
        tld_not_supported: "TLD_UNSUPPORTED",
        TldNotSupported: "TLD_UNSUPPORTED",
        emoji_tld_not_supported: "TLD_UNSUPPORTED",
        language_code_required: "INVALID_INPUT",
        unsupported_language_code: "INVALID_INPUT",
        incorrect_language_code: "INVALID_INPUT",
        language_code_missing: "INVALID_INPUT",
        LanguageCodeRequired: "INVALID_INPUT",
        invalid_contact: "INVALID_INPUT",
        additional_contact_info_required: "INVALID_INPUT",
        invalid_additional_contact_info: "INVALID_INPUT",
        domain_too_short: "INVALID_INPUT",
        domain_not_registered: "INVALID_INPUT",
        domain_not_renewable: "INVALID_INPUT",
        domain_already_renewing: "INVALID_INPUT",
        bought_too_recently: "INVALID_INPUT",
        claims_notice_required: "INVALID_INPUT",
        claims_required: "INVALID_INPUT",
      };
      const mapped = errCode ? DETERMINISTIC_400[errCode] : undefined;
      if (mapped) {
        throw new DomainAdapterError(mapped, `Vercel registrar ${errCode}`, {
          opLog: [{ endpoint, method, httpStatus: res.status, request: redactContactDeep(body), response: json }],
          retryable: false,
        });
      }
      throw new DomainAdapterError("PROVIDER_ERROR", `Vercel registrar HTTP ${res.status}${errCode ? ` (${errCode})` : ""}`, {
        opLog: [{ endpoint, method, httpStatus: res.status, request: redactContactDeep(body), response: json }],
        // 4xx (except 429/401/403 handled above) are deterministic.
        retryable: res.status >= 500,
      });
    }

    opLog.push({ endpoint, method, httpStatus: res.status, request: redactContactDeep(body), response: redactContactDeep(json) });
    return json as T;
  }

  function vercelContact(contact: DomainContact): Record<string, unknown> {
    return {
      firstName: contact.firstName,
      lastName: contact.lastName,
      email: contact.email,
      phone: contact.phone,
      address1: contact.address1,
      ...(contact.address2 ? { address2: contact.address2 } : {}),
      city: contact.city,
      ...(contact.state ? { state: contact.state } : {}),
      zip: contact.zip,
      country: contact.country,
      ...(contact.companyName ? { companyName: contact.companyName } : {}),
      ...(contact.fax ? { fax: contact.fax } : {}),
    };
  }

  const capabilities: ReadonlySet<AdapterCapability> = new Set([
    "search",
    "pricing",
    "register",
    "renew",
    "nameservers",
    "autoRenew",
    "transferIn",
    "transferStatus",
    "contactSchema",
    "contactVerification",
    // No provider "domain details" endpoint; no cancel-order endpoint;
    // no GET nameservers (write-only) — all honestly UNSUPPORTED/absent.
  ]);

  return {
    provider: "vercel",
    capabilities,

    async searchAvailability(names) {
      // One batched call — the endpoint accepts 1–200 exact names and returns
      // results in input order with register/renew prices for available ones.
      const json = await call<unknown>("POST", "/domains/search", { domains: names.slice(0, 200) });
      const arr = asArray(json);
      const byName = new Map<string, unknown>();
      for (const entry of arr) {
        const n = pickString((entry as Record<string, unknown>)?.domain ?? (entry as Record<string, unknown>)?.name);
        if (n) byName.set(n.toLowerCase(), entry);
      }
      return names.map((n) => (byName.has(n.toLowerCase()) ? mapAvailabilityEntry(byName.get(n.toLowerCase()), n) : { name: n, status: "Unknown" as const }));
    },

    async getPricing(name) {
      // GET /domains/{domain}/price → { years, purchasePrice, renewalPrice, transferPrice }
      const json = await call<Record<string, unknown>>("GET", `/domains/${encodeURIComponent(name)}/price`);
      return extractPriceEndpoint(json.price ?? json);
    },

    async getSupportedTlds() {
      // GET /tlds/supported → ["ac","academy",…] (strings, no dot).
      const json = await call<unknown>("GET", "/tlds/supported");
      const arr = asArray(json);
      const out: string[] = [];
      for (const entry of arr) {
        if (typeof entry === "string") out.push(entry.replace(/^\./, "").toLowerCase());
        else {
          const tld = pickString((entry as Record<string, unknown>)?.tld ?? (entry as Record<string, unknown>)?.name);
          const supported = (entry as Record<string, unknown>)?.supported;
          if (tld && supported !== false) out.push(tld.replace(/^\./, "").toLowerCase());
        }
      }
      return Array.from(new Set(out));
    },

    async getContactSchema(tld) {
      // Keyed by DOMAIN in the current API (GET /domains/{domain}/contact-info/schema);
      // a bare TLD is accepted as the path segment for generic-schema probing.
      try {
        const json = await call<unknown>("GET", `/domains/${encodeURIComponent(tld)}/contact-info/schema`);
        return (json && typeof json === "object" ? (json as Record<string, unknown>) : null);
      } catch (e) {
        if (e instanceof DomainAdapterError && e.code === "NOT_FOUND") return null;
        throw e;
      }
    },

    async getContactVerification(name) {
      // GET /domains/{domain}/contact-verification → { verified: true }
      // or { verified: false, verifyBy, email }; 400 bought_too_recently
      // within 30 minutes of the purchase.
      try {
        const json = await call<Record<string, unknown>>("GET", `/domains/${encodeURIComponent(name)}/contact-verification`);
        const r = (json ?? {}) as Record<string, unknown>;
        const verifiedRaw = r.verified;
        const verified = verifiedRaw === true ? true : verifiedRaw === false ? false : null;
        return {
          verified,
          verifyBy: pickString(r.verifyBy),
          email: pickString(r.email),
        };
      } catch (e) {
        if (e instanceof DomainAdapterError && e.code === "INVALID_INPUT") {
          // bought_too_recently → verification state not askable yet.
          return { verified: null, note: "BOUGHT_TOO_RECENTLY" };
        }
        throw e;
      }
    },

    async registerDomain(input: RegisterInput): Promise<RegistrationOutcome> {
      const body = {
        autoRenew: input.autoRenew,
        years: input.years,
        expectedPrice: input.expectedPriceUsdCents / 100,
        contactInformation: vercelContact(input.contact),
        ...(input.languageCode ? { languageCode: input.languageCode } : {}),
      };
      const json = await call<Record<string, unknown>>("POST", `/domains/${encodeURIComponent(input.name)}/buy`, body);
      const orderId = pickString(json.orderId ?? (json as Record<string, unknown>).id);
      const outcome: RegistrationOutcome = { kind: "submitted", providerOrderId: orderId };
      return outcome;
    },

    async getRegistrationStatus(providerOrderId, _name) {
      const json = await call<Record<string, unknown>>("GET", `/orders/${encodeURIComponent(providerOrderId)}`);
      return mapOrderStatus(json);
    },

    async renewDomain(name, years, expectedRenewUsdCents): Promise<RenewOutcome> {
      const body: Record<string, unknown> = { years, ...(expectedRenewUsdCents !== null ? { expectedPrice: expectedRenewUsdCents / 100 } : {}) };
      const json = await call<Record<string, unknown>>("POST", `/domains/${encodeURIComponent(name)}/renew`, body);
      const orderId = pickString(json.orderId ?? (json as Record<string, unknown>).id);
      const status = mapOrderStatus(json);
      if (status.kind === "completed") return { kind: "completed", expiresAt: status.expiresAt ?? null };
      return { kind: "submitted", providerOrderId: orderId };
    },

    async getDomainDetails(name) {
      // The registrar API does not publish a "domain details" endpoint; try
      // the conventional resource path and degrade gracefully. Callers treat
      // UNSUPPORTED as "reconcile from order status instead".
      try {
        const json = await call<Record<string, unknown>>("GET", `/domains/${encodeURIComponent(name)}`);
        const status = mapOrderStatus({ status: (json as Record<string, unknown>).status });
        return {
          status: pickString((json as Record<string, unknown>).status) ?? undefined,
          registeredAt: pickString((json as Record<string, unknown>).createdAt) ? new Date(String((json as Record<string, unknown>).createdAt)) : null,
          expiresAt: pickString((json as Record<string, unknown>).expiresAt) ? new Date(String((json as Record<string, unknown>).expiresAt)) : status.expiresAt ?? null,
          nameservers: Array.isArray((json as Record<string, unknown>).nameservers)
            ? ((json as Record<string, unknown>).nameservers as unknown[]).filter((x): x is string => typeof x === "string")
            : undefined,
        };
      } catch (e) {
        if (e instanceof DomainAdapterError && e.code === "NOT_FOUND") {
          throw new DomainAdapterError("UNSUPPORTED", "Provider does not expose domain details", { retryable: false });
        }
        throw e;
      }
    },

    async updateNameservers(name, nameservers) {
      // PATCH /domains/{domain}/nameservers → 204 No Content (echo our set).
      await call<unknown>("PATCH", `/domains/${encodeURIComponent(name)}/nameservers`, { nameservers });
      return { nameservers };
    },

    // NOTE: the registrar API has no GET nameservers endpoint (write-only)
    // — getNameservers stays unimplemented on this adapter.

    async setAutoRenew(name, enabled) {
      // PATCH /domains/{domain}/auto-renew → 204 No Content.
      await call<unknown>("PATCH", `/domains/${encodeURIComponent(name)}/auto-renew`, { autoRenew: enabled });
    },

    async transferDomain(name, authCode, contact): Promise<TransferOutcome> {
      // POST /domains/{domain}/transfer — authCode + autoRenew + years +
      // expectedPrice + contactInformation are ALL required. expectedPrice
      // comes from the per-domain price endpoint (transferPrice) so the
      // provider-side price guard still applies.
      const pricing = await this.getPricing(name);
      const expectedTransferUsdCents = pricing.registerUsdCents;
      if (expectedTransferUsdCents === null || expectedTransferUsdCents <= 0) {
        throw new DomainAdapterError("PRICE_CHANGED", "Transfer price unavailable — refusing to submit without expectedPrice", { retryable: false });
      }
      await call<Record<string, unknown>>("POST", `/domains/${encodeURIComponent(name)}/transfer`, {
        authCode,
        autoRenew: false,
        years: 1,
        expectedPrice: expectedTransferUsdCents / 100,
        contactInformation: vercelContact(contact),
      });
      // The API keys transfer STATUS by domain — carry the name as the handle.
      return { kind: "submitted", providerTransferId: name };
    },

    async getTransferStatus(providerTransferId) {
      // GET /domains/{domain}/transfer → { status: … } (domain-keyed; the
      // "transfer id" on this adapter IS the domain name).
      const json = await call<Record<string, unknown>>("GET", `/domains/${encodeURIComponent(providerTransferId)}/transfer`);
      const s = mapOrderStatus(json);
      return { kind: s.kind, errorCode: s.errorCode, errorMessage: s.errorMessage };
    },

    async cancelOrder() {
      // The Vercel registrar API exposes no order-cancellation endpoint.
      // Per the contract: report UNSUPPORTED — never simulate.
      throw new DomainAdapterError("UNSUPPORTED", "cancelOrder is not supported by the Vercel registrar API", { retryable: false });
    },

    /** Harvest (and clear) the sanitized request/response trail since the
     * last drain — order-service persists it on the DomainOrder. */
    drainOpLog() {
      return opLog.splice(0, opLog.length);
    },
  };
}
