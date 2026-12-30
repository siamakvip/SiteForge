// Admin: attribution recovery sweep (0.18.0). Idempotent: finalizes PENDING
// claims whose order is fully paid (settlement committed but the conversion
// write failed) and releases PENDING claims of cancelled orders. Safe to run
// on a schedule; every action is reported.

import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { reclaimStaleAttributions } from "@/modules/growth/attribution";

export async function POST(req: Request) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const body = (await req.json().catch(() => ({}))) as { scope?: unknown } | null;
  const scope =
    typeof body?.scope === "number" && Number.isFinite(body.scope) && body.scope > 0
      ? Math.min(Math.floor(body.scope), 500)
      : 200;
  try {
    const outcome = await reclaimStaleAttributions(scope);
    return ok({ reclaimed: outcome });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function GET() {
  return bad("Use POST to run the reclaim sweep.", 405, "METHOD_NOT_ALLOWED");
}
