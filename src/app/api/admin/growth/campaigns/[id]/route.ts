// Admin: PATCH (campaign edit + validated status machine + offer membership
// sync). Deletion is intentionally absent — campaigns archive, never vanish.

import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { updateCampaignAdmin } from "@/modules/growth/service";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return ok({ error: "JSON body required" }, 400);
  try {
    const campaign = await updateCampaignAdmin(id, body, guard.user.id);
    return ok({ campaign });
  } catch (e) {
    return errorResponse(e);
  }
}
