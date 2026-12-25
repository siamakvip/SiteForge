import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";
import { getSiteForOwnerOrAdmin } from "@/modules/builder/site-service";

/**
 * Phase 5 slice — contact-form inbox for a site.
 * GET   list submissions (newest first, 200 cap)
 * PATCH mark read: {ids: string[]} | {all: true}
 * DELETE remove one: ?id=<submissionId>
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  try {
    const { id } = await params;
    const site = await getSiteForOwnerOrAdmin(id, guard.user);
    if (!site) throw new Error("SITE_NOT_FOUND");
    const rows = await db.formSubmission.findMany({
      where: { siteId: id },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return ok({
      submissions: rows.map((r) => ({
        id: r.id,
        pageSlug: r.pageSlug,
        name: r.name,
        email: r.email,
        message: r.message,
        read: r.read,
        createdAt: r.createdAt,
      })),
    });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const body = (await req.json().catch(() => null)) as { ids?: string[]; all?: boolean } | null;
  if (!body) return errorResponse(new Error("INVALID_PAYLOAD"));
  try {
    const { id } = await params;
    const site = await getSiteForOwnerOrAdmin(id, guard.user);
    if (!site) throw new Error("SITE_NOT_FOUND");
    if (body.all === true) {
      const res = await db.formSubmission.updateMany({ where: { siteId: id, read: false }, data: { read: true } });
      return ok({ updated: res.count });
    }
    if (Array.isArray(body.ids) && body.ids.every((x) => typeof x === "string")) {
      const res = await db.formSubmission.updateMany({ where: { siteId: id, id: { in: body.ids } }, data: { read: true } });
      return ok({ updated: res.count });
    }
    return errorResponse(new Error("INVALID_PAYLOAD"));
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
    const subId = new URL(req.url).searchParams.get("id");
    if (!subId) throw new Error("SUBMISSION_NOT_FOUND");
    const row = await db.formSubmission.findFirst({ where: { id: subId, siteId: id }, select: { id: true } });
    if (!row) throw new Error("SUBMISSION_NOT_FOUND");
    await db.formSubmission.delete({ where: { id: subId } });
    return ok({ success: true });
  } catch (e) {
    return errorResponse(e);
  }
}
