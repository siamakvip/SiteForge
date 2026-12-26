import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";
import { findMediaUsage, updateSiteMediaMeta, deleteSiteMedia } from "@/modules/media/service";

/**
 * Single archive asset (roadmap V7 — zero-token dashboard operations on
 * MediaAsset metadata; the spec/blueprint are never written here, so no
 * PENDING-plan lock and no ledger version apply):
 * GET    /api/sites/[id]/media/[assetId] → asset detail + live usage scan
 * PATCH  /api/sites/[id]/media/[assetId] → { alt?, tags? } metadata edit
 * DELETE /api/sites/[id]/media/[assetId] → gated delete (refused while the
 *          spec / blueprint / live bundle still reference the asset)
 */
async function loadSiteForGuard(id: string, guard: Awaited<ReturnType<typeof requireApiUser>>) {
  if (!guard.ok) return null;
  const site = await db.site.findUnique({ where: { id } });
  if (!site || (site.ownerId !== guard.user.id && guard.user.role !== "ADMIN")) return null;
  return site;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string; assetId: string }> }) {
  const guard = await requireApiUser();
  const { id, assetId } = await params;
  const site = await loadSiteForGuard(id, guard);
  if (!site) return bad("Site not found.", 404);

  try {
    return ok(await findMediaUsage(id, assetId));
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; assetId: string }> }) {
  const guard = await requireApiUser();
  const { id, assetId } = await params;
  const site = await loadSiteForGuard(id, guard);
  if (!site) return bad("Site not found.", 404);

  const body = (await req.json().catch(() => null)) as { alt?: unknown; tags?: unknown } | null;
  if (!body) return bad("Invalid payload.", 400, "INVALID_PAYLOAD");

  try {
    const asset = await updateSiteMediaMeta(id, assetId, body);
    return ok({ asset });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; assetId: string }> }) {
  const guard = await requireApiUser();
  const { id, assetId } = await params;
  const site = await loadSiteForGuard(id, guard);
  if (!site) return bad("Site not found.", 404);

  try {
    return ok(await deleteSiteMedia(id, assetId));
  } catch (e) {
    return errorResponse(e);
  }
}
