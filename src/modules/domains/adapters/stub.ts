// TEST-ONLY stub adapter (see adapters/index.ts for the activation rules).
//
// Scripted behavior driven by a JSON script file (DOMAINS_STUB_SCRIPT env →
// path) so the e2e flow can exercise success/failure/unknown paths without
// touching the real registrar. Defaults to the happy path. This is test
// infrastructure — NOT a product capability, never shown in any UI.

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

export type StubScript = {
  /** names reported Taken regardless of real state */
  taken?: string[];
  /** names reported Premium */
  premium?: string[];
  /** register price (USD cents) reported for everything else */
  registerUsdCents?: number;
  renewUsdCents?: number;
  /** buy() throws with this adapter code */
  failRegisterWith?: string;
  /** getRegistrationStatus script — an ordered list of answers */
  registrationStatuses?: RegistrationStatus["kind"][];
  /** renew() throws with this adapter code */
  failRenewWith?: string;
  /** tlds reported as supported */
  tlds?: string[];
  /** contact-verification reports the registrant as NOT verified */
  contactUnverified?: boolean;
};

function loadScript(): StubScript {
  const path = process.env.DOMAINS_STUB_SCRIPT;
  if (!path) return {};
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require("node:fs") as typeof import("node:fs");
    return JSON.parse(fs.readFileSync(path, "utf8")) as StubScript;
  } catch {
    return {};
  }
}

const CAPS: ReadonlySet<AdapterCapability> = new Set([
  "search", "pricing", "register", "renew", "nameservers", "autoRenew", "transferIn", "transferStatus", "contactSchema", "contactVerification",
]);

export function createStubAdapter(): DomainAdapter {
  const script = loadScript();
  let opCounter = 0;
  let statusIndex = 0;
  const opLog: AdapterOpLogEntry[] = [];

  const defaultStatuses: RegistrationStatus["kind"][] = ["completed"];
  const statuses = script.registrationStatuses?.length ? script.registrationStatuses : defaultStatuses;

  function nextStatus(): RegistrationStatus["kind"] {
    const kind = statuses[Math.min(statusIndex, statuses.length - 1)];
    statusIndex += 1;
    return kind;
  }

  function log(endpoint: string, request: unknown, response: unknown) {
    opCounter += 1;
    opLog.push({ endpoint, method: "POST", httpStatus: 200, request: { stub: request }, response: { stub: response, n: opCounter } });
  }

  return {
    provider: "stub",
    capabilities: CAPS,

    async searchAvailability(names): Promise<AvailabilityResult[]> {
      log("/stub/search", names, null);
      return names.map((name) => {
        const tld = name.split(".").pop() ?? "";
        if (script.tlds && !script.tlds.includes(tld)) return { name, status: "Unsupported" as const };
        if (script.taken?.includes(name)) return { name, status: "Taken" as const };
        if (script.premium?.includes(name)) {
          return {
            name,
            status: "Premium" as const,
            pricing: { registerUsdCents: 99000, renewUsdCents: 49000, premium: true, currency: "USD" as const },
          };
        }
        return {
          name,
          status: "Available" as const,
          pricing: {
            registerUsdCents: script.registerUsdCents ?? 1200,
            renewUsdCents: script.renewUsdCents ?? 1400,
            premium: false,
            currency: "USD" as const,
          },
        };
      });
    },

    async getPricing(name): Promise<DomainPricing> {
      log("/stub/pricing", name, null);
      if (script.tlds && !script.tlds.includes(name.split(".").pop() ?? "")) {
        throw new DomainAdapterError("TLD_UNSUPPORTED", "stub: tld unsupported", { retryable: false });
      }
      return {
        registerUsdCents: script.registerUsdCents ?? 1200,
        renewUsdCents: script.renewUsdCents ?? 1400,
        premium: script.premium?.includes(name) ?? false,
        currency: "USD",
      };
    },

    async getSupportedTlds() {
      return script.tlds ?? ["com", "net", "org", "io", "dev", "app"];
    },

    async getContactSchema() {
      return null;
    },

    async getContactVerification() {
      return { verified: script.contactUnverified === true ? false : true };
    },

    async registerDomain(input: RegisterInput): Promise<RegistrationOutcome> {
      log("/stub/buy", { name: input.name, years: input.years, expectedPrice: input.expectedPriceUsdCents }, null);
      if (script.failRegisterWith) {
        throw new DomainAdapterError(script.failRegisterWith as never, "stub: scripted register failure", { retryable: false });
      }
      return { kind: "submitted", providerOrderId: `stub-order-${opCounter}` };
    },

    async getRegistrationStatus(providerOrderId): Promise<RegistrationStatus> {
      const kind = nextStatus();
      log("/stub/order-status", { providerOrderId, index: statusIndex }, { kind });
      if (kind === "completed") return { kind, expiresAt: new Date(Date.now() + 365 * 24 * 3600 * 1000), nameservers: ["ns1.stub.example", "ns2.stub.example"] };
      if (kind === "failed") return { kind, errorCode: "STUB_FAILURE", errorMessage: "stub: scripted failure" };
      return { kind };
    },

    async renewDomain(name, years): Promise<RenewOutcome> {
      log("/stub/renew", { name, years }, null);
      if (script.failRenewWith) {
        throw new DomainAdapterError(script.failRenewWith as never, "stub: scripted renew failure", { retryable: false });
      }
      return { kind: "completed", expiresAt: new Date(Date.now() + years * 365 * 24 * 3600 * 1000) };
    },

    async getDomainDetails(name): Promise<DomainDetails> {
      log("/stub/details", name, null);
      return { status: "active", expiresAt: new Date(Date.now() + 300 * 24 * 3600 * 1000), nameservers: ["ns1.stub.example"] };
    },

    async updateNameservers(name, nameservers) {
      log("/stub/nameservers", { name, nameservers }, null);
      if (nameservers.length === 0) throw new DomainAdapterError("INVALID_INPUT", "stub: empty NS", { retryable: false });
      return { nameservers };
    },

    async getNameservers() {
      return ["ns1.stub.example", "ns2.stub.example"];
    },

    async setAutoRenew(name, enabled) {
      log("/stub/autorenew", { name, enabled }, null);
    },

    async transferDomain(name, _authCode, _contact: DomainContact): Promise<TransferOutcome> {
      log("/stub/transfer", name, null);
      return { kind: "submitted", providerTransferId: `stub-transfer-${opCounter}` };
    },

    async getTransferStatus(id): Promise<TransferStatus> {
      log("/stub/transfer-status", id, null);
      return { kind: "pending" };
    },

    async cancelOrder() {
      throw new DomainAdapterError("UNSUPPORTED", "stub: cancel not supported", { retryable: false });
    },

    drainOpLog() {
      return opLog.splice(0, opLog.length);
    },
  };
}
