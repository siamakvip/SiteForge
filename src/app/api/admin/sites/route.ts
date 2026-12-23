import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { bad, ok } from "@/lib/api";
import { softDeleteSite, restoreDeletedSite } from "@/modules/builder/site-service";

export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const sites = await db.site.findMany({
    include: { owner: { select: { email: true } } },
    orderBy: { createdAt: "desc" },
  });

  return ok({
    sites: sites.map((s) => ({
      id: s.id,
      name: s.name,
      status: s.status,
      published: s.published,
      // Soft delete (management essentials) — admins see deleted sites and
      // can restore them.
      deletedAt: s.deletedAt,
      createdAt: s.createdAt,
      ownerId: s.ownerId,
      slug: s.slug,
      ownerEmail: s.owner.email,
    })),
  });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as {
    siteId?: string;
    published?: boolean;
    action?: string;
  } | null;

  if (!body?.siteId) return bad("siteId is required.");

  // Action form: restore a soft-deleted site.
  if (body.action === "restore") {
    try {
      await restoreDeletedSite(body.siteId, guard.user);
    } catch (e) {
      const code = e instanceof Error ? e.message : "";
      if (code === "SITE_NOT_FOUND") return bad("Site not found.", 404, code);
      if (code === "SITE_NOT_DELETED") return bad("Site is not deleted.", 400, code);
      return bad("Restore failed. Please try again.", 500);
    }
    return ok({ success: true });
  }

  if (typeof body.published !== "boolean") {
    return bad("published (boolean) or action=restore is required.");
  }

  const site = await db.site.findUnique({ where: { id: body.siteId }, select: { status: true } });
  if (!site) return bad("Site not found.", 404);
  if (site.status === "DELETED") {
    return bad("A deleted site cannot be published. Restore it first.", 400, "SITE_DELETED");
  }

  await db.site.update({
    where: { id: body.siteId },
    data: { published: body.published },
  });
  return ok({ success: true });
}

export async function DELETE(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const siteId = req.nextUrl.searchParams.get("siteId");
  if (!siteId) return bad("siteId is required.");

  // Soft delete (management essentials): status → DELETED + deletedAt stamp,
  // queued jobs cancelled, nothing physically removed — the site stays
  // restorable from this panel.
  try {
    await softDeleteSite(siteId, guard.user);
  } catch (e) {
    const code = e instanceof Error ? e.message : "";
    if (code === "SITE_NOT_FOUND") return bad("Site not found.", 404, code);
    return bad("Delete failed. Please try again.", 500);
  }

  return ok({ success: true });
}
