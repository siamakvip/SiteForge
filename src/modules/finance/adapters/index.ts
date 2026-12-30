// Adapter registry (spec §6): resolves provider keys → configured adapter
// instances from encrypted ProviderConfig rows. Credentials are decrypted
// per-request, never cached, never logged. Failover = enabled providers
// ordered by `priority`, filtered by accepted currency — and ONLY for NEW
// attempts: an in-flight payment is never retried on another provider before
// its status is definitively resolved (spec §6 Failover).

import { db } from "@/lib/db";
import { decryptJson } from "@/lib/secret-box";
import { finErr } from "../errors";
import type { PaymentAdapter } from "../types";
import { StripeAdapter } from "./stripe";
import { DodoAdapter } from "./dodo";
import { MockAdapter, assertMockAllowed } from "./mock";

export type ResolvedProvider = {
  adapter: PaymentAdapter;
  providerKey: string;
  mode: "test" | "live";
  credentials: Record<string, string>;
  currencies: string[] | null; // null = adapter default
};

/** Encrypted-at-rest product mapping resolver for Dodo (MoR needs products). */
async function resolveProviderProduct(input: {
  sku: string;
  currency: string;
  unitAmountMinor: bigint;
  name: string;
  providerKey: string;
  mode: "test" | "live";
  apiKey: string;
}): Promise<string> {
  const { ProviderSync } = await import("./provider-products");
  return ProviderSync.getOrCreateProduct(input);
}

function buildAdapter(providerKey: string, creds: Record<string, string>, mode: "test" | "live"): PaymentAdapter {
  switch (providerKey) {
    case "stripe":
      return new StripeAdapter({ apiKey: creds.apiKey, webhookSecret: creds.webhookSecret });
    case "dodo":
      return new DodoAdapter(
        { apiKey: creds.apiKey, webhookKey: creds.webhookKey },
        {
          mode,
          resolveProduct: (input) => resolveProviderProduct({ ...input, providerKey, mode, apiKey: creds.apiKey }),
        }
      );
    case "mock":
      assertMockAllowed();
      return new MockAdapter(process.env.PUBLIC_BASE_URL ?? "http://127.0.0.1:3000");
    default:
      throw finErr.providerUnknown(providerKey);
  }
}

export const KNOWN_PROVIDERS = ["stripe", "dodo"] as const;

/** Resolve one provider by key. Throws coded errors on any misconfiguration. */
export async function resolveProvider(providerKey: string): Promise<ResolvedProvider> {
  const config = await db.providerConfig.findUnique({ where: { providerKey } });
  if (!config) throw finErr.providerUnknown(providerKey);
  if (!config.enabled) throw finErr.providerDisabled(providerKey);
  const credentials = config.credentialsEnc ? decryptJson<Record<string, string>>(config.credentialsEnc) : {};
  const adapter = buildAdapter(providerKey, credentials, config.mode === "live" ? "live" : "test");
  return {
    adapter,
    providerKey,
    mode: config.mode === "live" ? "live" : "test",
    credentials,
    currencies: (config.currenciesJson as string[] | null) ?? null,
  };
}

/**
 * Preferred provider for a currency (failover order = priority ASC). Only
 * call this for NEW checkout attempts — never for in-flight payments.
 */
export async function resolvePreferredProvider(currency: string): Promise<ResolvedProvider> {
  const configs = await db.providerConfig.findMany({
    where: { enabled: true },
    orderBy: { priority: "asc" },
  });
  for (const config of configs) {
    const currencies = (config.currenciesJson as string[] | null) ?? null;
    if (currencies && !currencies.includes(currency.toUpperCase())) continue;
    try {
      return await resolveProvider(config.providerKey);
    } catch {
      // Unusable config — fall through to the next priority.
      continue;
    }
  }
  throw finErr.notConfigured();
}

/** The dev/test mock provider — guarded, never in production. */
export function resolveMockProvider(): ResolvedProvider {
  assertMockAllowed();
  return {
    adapter: new MockAdapter(process.env.PUBLIC_BASE_URL ?? "http://127.0.0.1:3000"),
    providerKey: "mock",
    mode: "test",
    credentials: {},
    currencies: ["USD", "EUR", "IRR"],
  };
}
