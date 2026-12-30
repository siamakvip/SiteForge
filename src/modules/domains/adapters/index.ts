// Domain adapter REGISTRY — the single place that knows which providers exist.
//
// Adding a future registrar (ResellerClub, Openprovider, …) = implement the
// DomainAdapter interface in a new file and register it here. NOTHING else
// changes: Domain Core resolves the active adapter through this registry from
// Setting.domainProvider.
//
// TEST-ONLY adapter: "stub" is registered ONLY when the process explicitly
// opts in with DOMAINS_TEST_ADAPTER=1 AND is not in production. It exists so
// the full DB flow (order → payment → job → registration) can be exercised by
// scripts/e2e-domains.mjs without touching the real registrar. It is NOT a
// product feature, is never selectable in the admin UI, and refuses to boot
// in production — per the spec, mock capabilities must never pose as real.

import { getSystemSettings } from "@/modules/ai-gateway/config";
import { DomainAdapterError, type DomainAdapter } from "../types";
import { createVercelAdapter } from "./vercel";
import { createStubAdapter } from "./stub";

type AdapterFactory = () => DomainAdapter;

const FACTORIES: Record<string, AdapterFactory> = {
  vercel: () => {
    const token = (process.env.DOMAINS_VERCEL_TOKEN ?? "").trim();
    if (!token) {
      throw new DomainAdapterError("NOT_CONFIGURED", "DOMAINS_VERCEL_TOKEN is not set");
    }
    return createVercelAdapter({ token, teamId: process.env.DOMAINS_VERCEL_TEAM_ID?.trim() || undefined });
  },
};

if (process.env.NODE_ENV !== "production" && process.env.DOMAINS_TEST_ADAPTER === "1") {
  FACTORIES.stub = createStubAdapter;
}

export function listRegisteredProviders(): string[] {
  return Object.keys(FACTORIES);
}

export type AdapterResolution =
  | { ok: true; adapter: DomainAdapter; provider: string }
  | { ok: false; error: "DOMAINS_DISABLED" | "DOMAINS_PROVIDER_UNKNOWN" | "DOMAINS_NOT_CONFIGURED"; provider: string | null };

/**
 * Resolve the ACTIVE adapter from system settings. Fails LOUDLY with a coded
 * result (never falls back to another provider) so misconfiguration is
 * visible instead of silently charging the wrong registrar.
 */
export async function resolveDomainAdapter(): Promise<AdapterResolution> {
  const settings = await getSystemSettings();
  const provider = settings?.domainProvider?.trim().toLowerCase() ?? "";
  if (!provider) return { ok: false, error: "DOMAINS_DISABLED", provider: null };
  const factory = FACTORIES[provider];
  if (!factory) return { ok: false, error: "DOMAINS_PROVIDER_UNKNOWN", provider };
  try {
    return { ok: true, adapter: factory(), provider };
  } catch (e) {
    if (e instanceof DomainAdapterError && e.code === "NOT_CONFIGURED") {
      return { ok: false, error: "DOMAINS_NOT_CONFIGURED", provider };
    }
    throw e;
  }
}

/** For services that already validated resolution and just need the adapter. */
export function requireAdapter(resolution: AdapterResolution): DomainAdapter {
  if (!resolution.ok) {
    throw new DomainAdapterError("NOT_CONFIGURED", resolution.error);
  }
  return resolution.adapter;
}
