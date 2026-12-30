// Admin: POST /api/admin/growth/preview — dry-run the offer pipeline for a
// placement WITHOUT writing any funnel events. Body:
// { placement, email?, limit?, offerId? }
// Default profile = the acting admin; email targets a real customer profile
// (admin scope, audited surface — the response contains offers only).

import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { previewPlacement } from "@/modules/growth/service";

export async function POST(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const placement = typeof body?.placement === "string" ? body.placement : "";
  if (!placement) return ok({ error: "placement is required" }, 400);
  try {
    const result = await previewPlacement({
      placement,
      adminUserId: guard.user.id,
      email: typeof body?.email === "string" && body.email.trim() ? body.email.trim() : null,
      limit: typeof body?.limit === "number" ? body.limit : undefined,
      offerId: typeof body?.offerId === "string" ? body.offerId : null,
    });
    return ok(result);
  } catch (e) {
    return errorResponse(e);
  }
}
