import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { bad, ok } from "@/lib/api";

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
  } | null;

  if (!body?.siteId || typeof body.published !== "boolean") {
    return bad("siteId and published (boolean) are required.");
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

  // BuildJob/ChangePlan/Upload rows reference the site — remove dependents first.
  await db.changePlan.deleteMany({ where: { siteId } });
  await db.buildJob.deleteMany({ where: { siteId } });
  await db.upload.deleteMany({ where: { siteId } });
  await db.site.delete({ where: { id: siteId } });

  return ok({ success: true });
}
