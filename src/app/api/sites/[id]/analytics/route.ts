import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { getViewStats } from "@/modules/analytics/views";
import { getSiteForOwnerOrAdmin } from "@/modules/builder/site-service";

/** GET — per-site visitor stats for the owner's analytics page (Phase 4). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const site = await getSiteForOwnerOrAdmin(id, guard.user);
    if (!site) throw new Error("SITE_NOT_FOUND");
    const url = new URL(req.url);
    const daysRaw = Number(url.searchParams.get("days") ?? "14");
    const days = Number.isFinite(daysRaw) ? Math.min(Math.max(Math.floor(daysRaw), 1), 90) : 14;
    return ok({ stats: await getViewStats(id, days) });
  } catch (e) {
    return errorResponse(e);
  }
}
