import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { clientIp } from "@/lib/rate-limit";
import { suggestDomains } from "@/modules/domains/search-service";

/**
 * Domain NAME SUGGESTIONS (spec §2-B). Works without AI: the deterministic
 * RuleBasedSuggester generates candidates, one batched availability call
 * prices them. POST { brand, industry?, keywords?, tlds?, locale? }.
 */
export async function POST(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as {
    brand?: unknown;
    industry?: unknown;
    keywords?: unknown;
    tlds?: unknown;
    locale?: unknown;
  } | null;
  if (!body || typeof body.brand !== "string" || body.brand.trim().length < 2) {
    return bad("Please provide a brand or business name.", 400, "DOMAIN_INVALID");
  }

  try {
    const result = await suggestDomains({
      brand: body.brand,
      industry: typeof body.industry === "string" ? body.industry : undefined,
      keywords: Array.isArray(body.keywords) ? body.keywords.filter((k): k is string => typeof k === "string") : undefined,
      tlds: Array.isArray(body.tlds) ? body.tlds.filter((t): t is string => typeof t === "string") : undefined,
      locale: typeof body.locale === "string" ? body.locale : guard.user.locale,
      rateKey: clientIp(req),
    });
    if (!result.ok) {
      return errorResponse(Object.assign(new Error(result.error), { code: result.error }));
    }
    return ok({ suggestions: result.suggestions });
  } catch (e) {
    return errorResponse(e);
  }
}
