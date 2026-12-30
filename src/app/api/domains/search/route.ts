import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { clientIp } from "@/lib/rate-limit";
import { searchDomains } from "@/modules/domains/search-service";

/**
 * Domain availability search (customer-facing).
 * POST { names: string[] } — 1..200 names; results carry statuses + USD
 * prices (purchase price + platform markup). Rate-limited per IP; cached
 * results served within the admin-configured TTL (browsing only — purchase
 * always re-verifies).
 */
export async function POST(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as { names?: unknown } | null;
  if (!body || !Array.isArray(body.names) || body.names.length === 0 || body.names.length > 200) {
    return bad("Provide 1–200 domain names.", 400, "DOMAIN_INVALID");
  }

  try {
    const result = await searchDomains(body.names.map(String), { rateKey: clientIp(req) });
    if (!result.ok) {
      return errorResponse(Object.assign(new Error(result.error), { code: result.error }));
    }
    return ok({ cached: result.cached, results: result.results });
  } catch (e) {
    return errorResponse(e);
  }
}
