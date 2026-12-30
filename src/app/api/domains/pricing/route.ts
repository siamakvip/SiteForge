import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { resolveDomainAdapter, requireAdapter } from "@/modules/domains/adapters";
import { computeSaleCents } from "@/modules/domains/pricing";
import { normalizeDomainInput } from "@/modules/domains/validation";
import { db } from "@/lib/db";

/**
 * Fresh per-domain pricing quote (GET ?name=). Never served from the search
 * cache. The quote carries quoteValidUntil (admin TTL) — purchase re-verifies
 * with expectedPrice anyway, so a stale quote fails safely, not wrongly.
 */
export async function GET(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  const name = req.nextUrl.searchParams.get("name") ?? "";
  const norm = normalizeDomainInput(name);
  if (!norm.ok) return bad(norm.error, 400, norm.error);

  try {
    const resolution = await resolveDomainAdapter();
    if (!resolution.ok) return errorResponse(Object.assign(new Error(resolution.error), { code: resolution.error }));
    const adapter = requireAdapter(resolution);

    const settings = await db.setting.findUnique({ where: { id: "system" } });
    const ttl = settings?.domainSearchTtlSeconds ?? 3600;
    const markupPct = settings?.domainMarkupPct ?? 15;
    const policy = await db.tldPolicy.findUnique({ where: { tld: norm.tld } });

    const pricing = await adapter.getPricing(norm.name);
    const purchaseCents = pricing.registerUsdCents;
    if (purchaseCents === null) return errorResponse(Object.assign(new Error("DOMAIN_PRICE_UNAVAILABLE"), { code: "DOMAIN_PRICE_UNAVAILABLE" }));

    const saleCents = computeSaleCents(
      purchaseCents,
      markupPct,
      policy?.markupOverridePct != null ? [{ tld: norm.tld, markupOverridePct: policy.markupOverridePct }] : [],
      norm.tld
    );
    return ok({
      name: norm.name,
      purchaseUsdCents: purchaseCents,
      renewUsdCents: pricing.renewUsdCents,
      saleUsdCents: saleCents,
      currency: "USD",
      quoteValidUntil: new Date(Date.now() + Math.max(0, ttl) * 1000).toISOString(),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
