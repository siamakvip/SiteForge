// Admin: promotions (0.18.0) — GET list / POST create.
// RBAC via requireApiAdmin; every mutation is audited (GrowthAudit).

import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { createPromotionAdmin, listPromotionsAdmin } from "@/modules/growth/promotions";

export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  try {
    const promotions = await listPromotionsAdmin();
    return ok({ promotions });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return ok({ error: "JSON body required" }, 400);
  try {
    const promotion = await createPromotionAdmin(body, guard.user.id);
    return ok({ promotion }, 201);
  } catch (e) {
    return errorResponse(e);
  }
}
