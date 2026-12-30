// Admin: GET /api/admin/growth/overview — 7-day funnel totals, top offers,
// placement registry (the admin "Placements" subpage renders from here).

import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { growthOverview } from "@/modules/growth/service";

export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  try {
    const overview = await growthOverview();
    return ok(overview);
  } catch (e) {
    return errorResponse(e);
  }
}
