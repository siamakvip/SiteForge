// GET /api/growth/offers?placement=dashboard[&limit=3][&domainId=…][&siteId=…]
//
// THE single offer surface for the whole product (spec §6): eligibility,
// targeting, frequency capping and ranking all happen HERE — the frontend
// only renders what it receives. Per-user data → Cache-Control: private,
// no-store (a controlled cache layer can sit in front later; conversion-time
// eligibility is re-validated by the order flows regardless).

import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, bad, errorResponse } from "@/lib/api";
import { allow } from "@/lib/rate-limit";
import { isPlacement } from "@/modules/growth/types";
import { servePlacement } from "@/modules/growth/service";

export async function GET(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  if (!allow(`growth-offers:${guard.user.id}`, 120, 60_000)) {
    return bad("Too many requests. Please slow down.", 429, "GROWTH_RATE_LIMITED");
  }

  const params = req.nextUrl.searchParams;
  const placement = params.get("placement") ?? "";
  const limitRaw = Number(params.get("limit") ?? 3);
  const domainId = params.get("domainId");
  const siteId = params.get("siteId");

  if (!isPlacement(placement)) {
    return bad(`Unknown placement "${placement}".`, 400, "GROWTH_PLACEMENT_UNKNOWN");
  }

  try {
    const result = await servePlacement({
      userId: guard.user.id,
      locale: guard.user.locale,
      placement,
      limit: Number.isFinite(limitRaw) ? limitRaw : undefined,
      domainId,
      siteId,
    });
    const res = ok({ offers: result.offers, sessionId: result.sessionId });
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  } catch (e) {
    return errorResponse(e);
  }
}
