// Vercel Domains Registrar adapter — the phase-1 operational provider.
//
// API reference (checked 2026-12-30): https://vercel.com/docs/domains/registrar-api
//   base     https://api.vercel.com/v1/registrar
//   auth     Authorization: Bearer <token>  (env DOMAINS_VERCEL_TOKEN)
//   scope    optional team via DOMAINS_VERCEL_TEAM_ID (?teamId=…)
// Endpoints used here (exact paths from the official REST reference):
//   POST /domains/search                      batch search (1–200 names)
//   GET  /domains/availability?name=…         single availability
//   POST /domains/availability/bulk           bulk availability
//   GET  /tlds                                supported TLD catalog
//   GET  /tlds/pricing                        per-TLD pricing
//   GET  /domains/pricing?name=…              per-domain pricing
//   GET  /tlds/contact-schemas?tld=…          TLD-specific contact fields
//   POST /domains/{domain}/buy                purchase → { orderId, _links }
//   GET  /orders/{orderId}                    order status
//   POST /domains/{domain}/renew              renewal
//   POST /domains/{domain}/autorenew          auto-renew toggle
//   POST /domains/{domain}/nameservers        NS update
//   GET  /domains/{domain}/auth-code          outbound transfer auth code
//   POST /transfers                           transfer INTO Vercel
//   GET  /transfers/{transferId}              transfer status
//
// Known real limitations (documented in docs/DOMAINS.md):
//   - NO sandbox/test mode; purchases bill a real payment method.
//   - NO cancel-order endpoint → cancelOrder = UNSUPPORTED.
//   - NO "get domain details" endpoint in the registrar API → getDomainDetails
//     probes the registry-ish endpoints we DO have; may be incomplete.
//   - Prices are USD (dollars in the API; converted to cents here).
//   - Registrant email must be verified within 15 days or the domain goes on
//     clientHold; ICANN 60-day transfer locks apply after registration.

import {
  DomainAdapterError,
  type AdapterCapability,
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
  return typeof v === "number" && Number.isFinite(v) ? v : null;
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
    method: "GET" | "POST",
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
      // Map the documented purchase errors to precise adapter codes.
      if (errCode === "DomainNotAvailable") {
        throw new DomainAdapterError("UNAVAILABLE", "Domain is no longer available", {
          opLog: [{ endpoint, method, httpStatus: res.status, request: redactContactDeep(body), response: json }],
          retryable: false,
        });
      }
      if (errCode === "ExpectedPriceMismatch" || errCode === "OrderTooExpensive") {
        throw new DomainAdapterError("PRICE_CHANGED", "Provider price changed since quote", {
          opLog: [{ endpoint, method, httpStatus: res.status, request: redactContactDeep(body), response: json }],
          retryable: false,
        });
      }
      if (errCode === "TldNotSupported" || errCode === "EmojiTldNotSupported") {
        throw new DomainAdapterError("TLD_UNSUPPORTED", "TLD not supported by the provider", {
          opLog: [{ endpoint, method, httpStatus: res.status, response: json }],
          retryable: false,
        });
      }
      if (errCode === "LanguageCodeRequired") {
        throw new DomainAdapterError("INVALID_INPUT", "IDN registration requires a language code", {
          opLog: [{ endpoint, method, httpStatus: res.status, response: json }],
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
    // No provider "domain details" endpoint; no cancel-order endpoint.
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
      const json = await call<unknown>("GET", "/domains/pricing", undefined, { name });
      const r = (json ?? {}) as Record<string, unknown>;
      return extractPrice(r.price ?? r.pricing ?? json);
    },

    async getSupportedTlds() {
      const json = await call<unknown>("GET", "/tlds");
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
      const json = await call<unknown>("GET", "/tlds/contact-schemas", undefined, { tld });
      return (json && typeof json === "object" ? (json as Record<string, unknown>) : null);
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
      const json = await call<Record<string, unknown>>("POST", `/domains/${encodeURIComponent(name)}/nameservers`, { nameservers });
      const ns = Array.isArray(json.nameservers) ? (json.nameservers as unknown[]).filter((x): x is string => typeof x === "string") : nameservers;
      return { nameservers: ns };
    },

    async getNameservers(name) {
      const json = await call<Record<string, unknown>>("GET", `/domains/${encodeURIComponent(name)}/nameservers`);
      const arr = Array.isArray(json) ? json : ((json as Record<string, unknown>).nameservers as unknown[]);
      return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === "string") : [];
    },

    async setAutoRenew(name, enabled) {
      await call<unknown>("POST", `/domains/${encodeURIComponent(name)}/autorenew`, { autoRenew: enabled });
    },

    async transferDomain(name, _authCode, contact): Promise<TransferOutcome> {
      const json = await call<Record<string, unknown>>("POST", "/transfers", {
        domain: name,
        contactInformation: vercelContact(contact),
      });
      return { kind: "submitted", providerTransferId: pickString(json.transferId ?? json.orderId ?? json.id) };
    },

    async getTransferStatus(providerTransferId) {
      const json = await call<Record<string, unknown>>("GET", `/transfers/${encodeURIComponent(providerTransferId)}`);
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
