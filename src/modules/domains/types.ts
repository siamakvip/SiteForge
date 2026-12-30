// Domain Management System — the Registrar Adapter CONTRACT (Domain Core).
//
// Everything in src/modules/domains/* speaks THIS vocabulary only. Adapters
// (src/modules/domains/adapters/*) translate provider HTTP/JSON into these
// types. Business rules (orders, lifecycle, pricing) never see a provider
// payload — that is what makes adding ResellerClub / Openprovider a
// file-plus-registry-entry operation instead of a rewrite.
//
// Error contract: adapters throw DomainAdapterError with a code from
// ADAPTER_ERROR_CODES. `UNSUPPORTED` is a first-class answer — an adapter
// must NEVER simulate an operation it cannot actually perform.

export type DomainAvailabilityStatus =
  | "Available"
  | "Taken"
  | "Premium"
  | "Unsupported"
  | "Unknown";

export type DomainPricing = {
  /** USD cents; null = provider did not report it. */
  registerUsdCents: number | null;
  renewUsdCents: number | null;
  premium: boolean;
  currency: "USD";
};

export type AvailabilityResult = {
  name: string;
  status: DomainAvailabilityStatus;
  pricing?: DomainPricing;
};

export type RegisterInput = {
  name: string;
  years: number;
  /** Expected total registration price (USD cents) — the provider MUST
   * refuse to complete if the real price differs (Vercel: ExpectedPriceMismatch). */
  expectedPriceUsdCents: number;
  autoRenew: boolean;
  contact: DomainContact;
  /** BCP-47 language for IDN/punycode registrations (e.g. "fa", "en"). */
  languageCode?: string;
};

export type DomainContact = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address1: string;
  address2?: string;
  city: string;
  state?: string;
  zip: string;
  /** ISO 3166 alpha-2. */
  country: string;
  companyName?: string;
  fax?: string;
};

export type RegistrationOutcome =
  | { kind: "submitted"; providerOrderId: string | null }
  | { kind: "completed"; providerOrderId: string | null; expiresAt?: Date | null; nameservers?: string[] };

export type RegistrationStatusKind =
  | "completed"
  | "pending"
  | "failed"
  | "unknown";

export type RegistrationStatus = {
  kind: RegistrationStatusKind;
  /** Definitive failure reason (provider code) when kind === "failed". */
  errorCode?: string;
  errorMessage?: string;
  expiresAt?: Date | null;
  nameservers?: string[];
};

export type DomainDetails = {
  status?: string;
  registeredAt?: Date | null;
  expiresAt?: Date | null;
  nameservers?: string[];
  locked?: boolean;
};

export type RenewOutcome =
  | { kind: "submitted"; providerOrderId: string | null }
  | { kind: "completed"; expiresAt?: Date | null };

export type TransferOutcome =
  | { kind: "submitted"; providerTransferId: string | null };

export type TransferStatus = {
  kind: RegistrationStatusKind;
  errorCode?: string;
  errorMessage?: string;
};

/** Registrant contact-email verification (Vercel: clientHold after 15 days). */
export type ContactVerificationStatus = {
  /** true = verified · false = pending (verifyBy set) · null = cannot ask now. */
  verified: boolean | null;
  verifyBy?: string | null;
  email?: string | null;
  note?: string;
};

export type AdapterOpLogEntry = {
  endpoint: string;
  method: string;
  httpStatus?: number;
  /** Sanitized — secrets and contact PII stripped before storage. */
  request?: unknown;
  response?: unknown;
};

export const ADAPTER_ERROR_CODES = [
  "UNSUPPORTED",
  "TIMEOUT",
  "RATE_LIMITED",
  "AUTH",
  "NOT_CONFIGURED",
  "PROVIDER_ERROR",
  "UNAVAILABLE",
  "PRICE_CHANGED",
  "TLD_UNSUPPORTED",
  "INVALID_INPUT",
  "NOT_FOUND",
] as const;

export type AdapterErrorCode = (typeof ADAPTER_ERROR_CODES)[number];

export class DomainAdapterError extends Error {
  code: AdapterErrorCode;
  opLog: AdapterOpLogEntry[];
  retryable: boolean;

  constructor(code: AdapterErrorCode, message: string, opts?: { opLog?: AdapterOpLogEntry[]; retryable?: boolean }) {
    super(message);
    this.name = "DomainAdapterError";
    this.code = code;
    this.opLog = opts?.opLog ?? [];
    // Default retryability mirrors jobs/policy.ts: transport-ish failures
    // retry, deterministic answers do not.
    this.retryable = opts?.retryable ?? (code === "TIMEOUT" || code === "RATE_LIMITED" || code === "PROVIDER_ERROR");
  }
}

/** Operations an adapter can advertise. UI hides features the adapter lacks. */
export const ADAPTER_CAPABILITIES = [
  "search",
  "pricing",
  "register",
  "renew",
  "nameservers",
  "autoRenew",
  "transferIn",
  "transferStatus",
  "details",
  "contactSchema",
  "contactVerification",
  "cancelOrder",
] as const;

export type AdapterCapability = (typeof ADAPTER_CAPABILITIES)[number];

export interface DomainAdapter {
  readonly provider: string;
  readonly capabilities: ReadonlySet<AdapterCapability>;

  /** Exact-name availability (+ optional pricing). Batch ≤ 200 per call. */
  searchAvailability(names: string[]): Promise<AvailabilityResult[]>;
  /** Fresh per-domain pricing (register + renew, USD cents). */
  getPricing(name: string): Promise<DomainPricing>;
  /** TLDs the provider can actually register (lowercase, no dot). */
  getSupportedTlds(): Promise<string[]>;
  /** TLD-specific registrant contact schema; null = generic contact only. */
  getContactSchema(tld: string): Promise<Record<string, unknown> | null>;
  /** Registrant contact-email verification state (clientHold risk). */
  getContactVerification?(name: string): Promise<ContactVerificationStatus>;

  registerDomain(input: RegisterInput): Promise<RegistrationOutcome>;
  /** Ask the provider about a previously SUBMITTED order. */
  getRegistrationStatus(providerOrderId: string, name: string): Promise<RegistrationStatus>;

  renewDomain(name: string, years: number, expectedRenewUsdCents: number | null): Promise<RenewOutcome>;

  /** Full registrar-side record; DomainAdapterError(UNSUPPORTED) when absent. */
  getDomainDetails(name: string): Promise<DomainDetails>;
  updateNameservers(name: string, nameservers: string[]): Promise<{ nameservers: string[] }>;
  /** Optional where the provider has no read-back endpoint. */
  getNameservers?(name: string): Promise<string[]>;
  setAutoRenew(name: string, enabled: boolean): Promise<void>;

  /** Transfer a customer-owned domain INTO the platform registrar account. */
  transferDomain(name: string, authCode: string, contact: DomainContact): Promise<TransferOutcome>;
  getTransferStatus(providerTransferId: string): Promise<TransferStatus>;
  /** Only when the provider supports voiding a pending order. */
  cancelOrder(providerOrderId: string): Promise<void>;

  /** Harvest (and clear) the sanitized req/res trail since the last drain.
   * order-service persists this on DomainOrder.providerLogJson for diagnostics. */
  drainOpLog(): AdapterOpLogEntry[];
}

/** Provider-supported capability probe used by services + UI flags. */
export function adapterSupports(adapter: DomainAdapter, capability: AdapterCapability): boolean {
  return adapter.capabilities.has(capability);
}
