// Admin: GET (segments incl. system) / POST (custom segment).

import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { SYSTEM_SEGMENTS } from "@/modules/growth/segments";
import { createSegmentAdmin, listSegmentsAdmin } from "@/modules/growth/service";

export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  try {
    const segments = await listSegmentsAdmin();
    return ok({ segments, systemSegmentDefs: SYSTEM_SEGMENTS });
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
    const segment = await createSegmentAdmin(body, guard.user.id);
    return ok({ segment }, 201);
  } catch (e) {
    return errorResponse(e);
  }
}
