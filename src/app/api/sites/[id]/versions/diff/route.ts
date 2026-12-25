import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { getSiteForOwnerOrAdmin } from "@/modules/builder/site-service";
import { diffVersions } from "@/modules/builder/versioning";

/**
 * Phase 5 (advanced versioning): structural diff between two stored versions.
 * GET /api/sites/:id/versions/diff?from=3&to=7 — from = older, to = newer.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const site = await getSiteForOwnerOrAdmin(id, guard.user);
    if (!site) throw new Error("SITE_NOT_FOUND");

    const url = new URL(req.url);
    const from = Number(url.searchParams.get("from"));
    const to = Number(url.searchParams.get("to"));
    if (!Number.isInteger(from) || from < 1 || !Number.isInteger(to) || to < 1) {
      throw new Error("INVALID_VERSION_RANGE");
    }

    return ok(await diffVersions(id, from, to));
  } catch (e) {
    return errorResponse(e);
  }
}
