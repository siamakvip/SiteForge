import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";
import { getSiteForOwnerOrAdmin } from "@/modules/builder/site-service";

/**
 * P3 (ENGINE-PIVOT) — newsletter subscriber list for a site.
 * GET    list subscribers (newest first, 200 cap)
 * DELETE remove one: ?id=<subscriberId>
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  try {
    const { id } = await params;
    const site = await getSiteForOwnerOrAdmin(id, guard.user);
    if (!site) throw new Error("SITE_NOT_FOUND");
    const rows = await db.newsletterSubscriber.findMany({
      where: { siteId: id },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return ok({
      subscribers: rows.map((r) => ({
        id: r.id,
        pageSlug: r.pageSlug,
        email: r.email,
        createdAt: r.createdAt,
      })),
    });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  try {
    const { id } = await params;
    const site = await getSiteForOwnerOrAdmin(id, guard.user);
    if (!site) throw new Error("SITE_NOT_FOUND");
    const subscriberId = new URL(req.url).searchParams.get("id");
    if (!subscriberId) return errorResponse("SUBSCRIBER_ID_REQUIRED");
    // siteId in the where — an owner can only delete their own rows.
    await db.newsletterSubscriber.deleteMany({ where: { id: subscriberId, siteId: id } });
    return ok({ deleted: true });
  } catch (e) {
    return errorResponse(e);
  }
}
