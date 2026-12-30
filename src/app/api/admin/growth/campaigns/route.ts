// Admin: GET (campaigns) / POST (create campaign). Campaign activation and
// pausing happen through PATCH — no redeploy needed (spec §10).

import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { createCampaignAdmin, listCampaignsAdmin } from "@/modules/growth/service";

export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  try {
    const campaigns = await listCampaignsAdmin();
    return ok({ campaigns });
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
    const campaign = await createCampaignAdmin(body, guard.user.id);
    return ok({ campaign }, 201);
  } catch (e) {
    return errorResponse(e);
  }
}
