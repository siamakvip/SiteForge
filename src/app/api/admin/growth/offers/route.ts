// Admin: GET (list offers + funnel metrics) / POST (create offer).
// RBAC via requireApiAdmin; every mutation is audited (GrowthAudit).

import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { createOfferAdmin, listOffersAdmin } from "@/modules/growth/service";

export async function GET(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  try {
    const status = req.nextUrl.searchParams.get("status")?.trim() || undefined;
    const type = req.nextUrl.searchParams.get("type")?.trim() || undefined;
    const offers = await listOffersAdmin({ status, type });
    return ok({ offers });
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
    const offer = await createOfferAdmin(body, guard.user.id);
    return ok({ offer }, 201);
  } catch (e) {
    return errorResponse(e);
  }
}
