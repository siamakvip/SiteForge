// Admin: GET /api/admin/growth/analytics?from=&to=&groupBy=offer|campaign|placement|segment
// Funnel metrics per spec §11 (Impressions, Unique Reach, CTR, Conversion
// Rate, Dismissal Rate, Revenue…). Revenue stays a string (BigInt-safe wire).

import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { growthAnalytics } from "@/modules/growth/service";

export async function GET(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  try {
    const result = await growthAnalytics({
      from: req.nextUrl.searchParams.get("from") ?? undefined,
      to: req.nextUrl.searchParams.get("to") ?? undefined,
      groupBy: req.nextUrl.searchParams.get("groupBy") ?? undefined,
    });
    return ok(result);
  } catch (e) {
    return errorResponse(e);
  }
}
