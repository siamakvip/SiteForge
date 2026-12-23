import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { softDeleteSite, getSiteForOwnerOrAdmin } from "@/modules/builder/site-service";

/** Site metadata for owner/admin (no spec payload — use the page data for that). */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const site = await getSiteForOwnerOrAdmin(id, guard.user);
    if (!site) throw new Error("SITE_NOT_FOUND");
    return ok({
      site: {
        id: site.id,
        name: site.name,
        slug: site.slug,
        status: site.status,
        published: site.published,
        domainMode: site.domainMode,
        ownerId: site.ownerId,
        createdAt: site.createdAt,
        updatedAt: site.updatedAt,
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    // Soft delete (management essentials): status → DELETED, data kept, the
    // owner's site count drops; an admin can restore the site later.
    await softDeleteSite(id, guard.user);
    return ok({ success: true });
  } catch (e) {
    return errorResponse(e);
  }
}
