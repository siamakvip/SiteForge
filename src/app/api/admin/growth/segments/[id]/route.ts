// Admin: PATCH (segment edit — system segments keep definition/slug frozen)
// / DELETE (system segments are protected).

import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { deleteSegmentAdmin, updateSegmentAdmin } from "@/modules/growth/service";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return ok({ error: "JSON body required" }, 400);
  try {
    const segment = await updateSegmentAdmin(id, body, guard.user.id);
    return ok({ segment });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const { id } = await ctx.params;
  try {
    const result = await deleteSegmentAdmin(id, guard.user.id);
    return ok(result);
  } catch (e) {
    return errorResponse(e);
  }
}
