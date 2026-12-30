// Domain SEARCH + SUGGESTIONS service (Domain Core).
//
// Caching: availability results are cached per (provider, sorted query) with
// the admin-configurable TTL — caching serves BROWSING only. Purchase always
// re-verifies availability + price against the provider (spec §2-A/§2-C).
//
// Statuses: Available / Taken / Premium / Unsupported / Unknown. Provider
// timeouts and rate limits produce "Unknown" rows (never fake answers), and
// the sale price is attached to Available/Premium rows via pricing.ts.

import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { allow } from "@/lib/rate-limit";
import { DomainAdapterError } from "./types";
import { resolveDomainAdapter, requireAdapter } from "./adapters";
import { computeSaleCents, type TldMarkupOverride } from "./pricing";
import { normalizeDomainInput } from "./validation";
import { RuleBasedSuggester, type NameSuggester, type SuggestInput, type SuggestCandidate } from "./suggester";

export type SearchRow = {
  name: string;
  unicodeName?: string;
  status: "Available" | "Taken" | "Premium" | "Unsupported" | "Unknown";
  purchaseUsdCents: number | null;
  renewUsdCents: number | null;
  saleUsdCents: number | null;
  premium: boolean;
  /** set when the row is Unknown (timeout / rate limit / provider outage) */
  reason?: string;
};

export type SearchOutcome =
  | { ok: true; cached: boolean; results: SearchRow[] }
  | { ok: false; error: "DOMAINS_DISABLED" | "DOMAINS_PROVIDER_UNKNOWN" | "DOMAINS_NOT_CONFIGURED" | "RATE_LIMITED" };

const MAX_BATCH = 200;

function cacheKey(provider: string, names: string[]): string {
  return `${provider}:${createHash("sha256").update(names.map((n) => n.toLowerCase()).sort().join("|")).digest("hex").slice(0, 40)}`;
}

function attachSalePrices(
  rows: SearchRow[],
  markupPct: number,
  tldOverrides: TldMarkupOverride[]
): SearchRow[] {
  return rows.map((r) => {
    if ((r.status === "Available" || r.status === "Premium") && r.purchaseUsdCents !== null) {
      const tld = r.name.split(".").pop() ?? "";
      return { ...r, saleUsdCents: computeSaleCents(r.purchaseUsdCents, markupPct, tldOverrides, tld) };
    }
    return r;
  });
}

function rowsFromAdapter(
  results: { name: string; status: string; pricing?: { registerUsdCents: number | null; renewUsdCents: number | null; premium: boolean } }[]
): SearchRow[] {
  return results.map((r) => ({
    name: r.name,
    status: (["Available", "Taken", "Premium", "Unsupported", "Unknown"].includes(r.status)
      ? r.status
      : "Unknown") as SearchRow["status"],
    purchaseUsdCents: r.pricing?.registerUsdCents ?? null,
    renewUsdCents: r.pricing?.renewUsdCents ?? null,
    saleUsdCents: null,
    premium: r.pricing?.premium ?? false,
  }));
}

/** Lookup with per-IP rate limiting (spec §4: rate limiting for search). */
export async function searchDomains(
  rawNames: string[],
  opts: { rateKey?: string } = {}
): Promise<SearchOutcome> {
  if (opts.rateKey && !allow(`dom-search:${opts.rateKey}`, 30, 5 * 60_000)) {
    return { ok: false, error: "RATE_LIMITED" };
  }

  const resolution = await resolveDomainAdapter();
  if (!resolution.ok) return { ok: false, error: resolution.error };
  const adapter = requireAdapter(resolution);

  // Normalize + de-dup + cap (single user query never exceeds one batch).
  const names: string[] = [];
  const unicodeByName = new Map<string, string>();
  for (const raw of rawNames.slice(0, MAX_BATCH)) {
    const norm = normalizeDomainInput(raw);
    if (!norm.ok) continue;
    if (!names.includes(norm.name)) {
      names.push(norm.name);
      if (norm.unicodeName !== norm.name) unicodeByName.set(norm.name, norm.unicodeName);
    }
  }
  if (names.length === 0) return { ok: true, cached: false, results: [] };

  const settings = await db.setting.findUnique({ where: { id: "system" } });
  const ttl = Math.max(0, settings?.domainSearchTtlSeconds ?? 3600);
  const markupPct = settings?.domainMarkupPct ?? 15;
  const policies = await db.tldPolicy.findMany({ where: { markupOverridePct: { not: null } } });
  const tldOverrides = policies.map((p) => ({ tld: p.tld, markupOverridePct: p.markupOverridePct ?? null }));

  // Cache read (browsing only).
  const key = cacheKey(adapter.provider, names);
  if (ttl > 0) {
    const hit = await db.domainSearchCache.findUnique({ where: { cacheKey: key } }).catch(() => null);
    if (hit && hit.expiresAt > new Date()) {
      const cachedRows = (hit.resultJson as SearchRow[]) ?? [];
      return { ok: true, cached: true, results: attachSalePrices(cachedRows, markupPct, tldOverrides) };
    }
  }

  let rows: SearchRow[];
  try {
    const adapterResults = await adapter.searchAvailability(names);
    rows = rowsFromAdapter(adapterResults);
  } catch (e) {
    if (e instanceof DomainAdapterError) {
      // Provider failure → honest Unknown rows (never a fabricated answer).
      rows = names.map((n) => ({ name: n, status: "Unknown" as const, purchaseUsdCents: null, renewUsdCents: null, saleUsdCents: null, premium: false, reason: e.code }));
    } else {
      throw e;
    }
  }
  rows = rows.map((r) => ({ ...r, unicodeName: unicodeByName.get(r.name) }));

  if (ttl > 0 && rows.every((r) => r.status !== "Unknown")) {
    await db.domainSearchCache
      .upsert({
        where: { cacheKey: key },
        update: { resultJson: rows, provider: adapter.provider, expiresAt: new Date(Date.now() + ttl * 1000) },
        create: { cacheKey: key, resultJson: rows, provider: adapter.provider, expiresAt: new Date(Date.now() + ttl * 1000) },
      })
      .catch(() => undefined);
  }

  return { ok: true, cached: false, results: attachSalePrices(rows, markupPct, tldOverrides) };
}

export type SearchError = "DOMAINS_DISABLED" | "DOMAINS_PROVIDER_UNKNOWN" | "DOMAINS_NOT_CONFIGURED" | "RATE_LIMITED";

export type SuggestOutcome =
  | { ok: true; suggestions: (SuggestCandidate & { row: SearchRow })[] }
  | { ok: false; error: SearchError };

let suggester: NameSuggester | null = null;
/** Test hook — swap the rule engine for an AI generator later. */
export function setSuggester(s: NameSuggester | null): void {
  suggester = s;
}

/**
 * Suggest names for a brand: the pluggable suggester produces candidates,
 * then ONE batched availability call prices and filters them. Works fully
 * without AI (deterministic RuleBasedSuggester is the default engine).
 */
export async function suggestDomains(
  input: SuggestInput & { rateKey?: string }
): Promise<SuggestOutcome> {
  if (input.rateKey && !allow(`dom-suggest:${input.rateKey}`, 10, 5 * 60_000)) {
    return { ok: false, error: "RATE_LIMITED" };
  }
  const engine = suggester ?? new RuleBasedSuggester();
  const candidates = engine.suggest(input);
  if (candidates.length === 0) return { ok: true, suggestions: [] };

  const search = await searchDomains(candidates.map((c) => c.name), { rateKey: undefined });
  if (!search.ok) return { ok: false, error: search.error };

  const rowByName = new Map(search.results.map((r) => [r.name, r]));
  const suggestions = candidates
    .map((c) => ({ ...c, row: rowByName.get(c.name) }))
    .filter((s): s is SuggestCandidate & { row: SearchRow } => Boolean(s.row))
    .filter((s) => s.row.status === "Available" || s.row.status === "Premium")
    .sort((a, b) => (a.row.status === "Available" ? -1 : 1) - (b.row.status === "Available" ? -1 : 1) || (a.row.saleUsdCents ?? 0) - (b.row.saleUsdCents ?? 0));

  return { ok: true, suggestions: suggestions.slice(0, 12) };
}
