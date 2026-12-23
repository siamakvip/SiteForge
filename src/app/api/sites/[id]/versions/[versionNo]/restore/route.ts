import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { getSiteForOwnerOrAdmin } from "@/modules/builder/site-service";
import { restoreVersion } from "@/modules/builder/versioning";

/**
 * Restore the site spec to a stored version (dashboard rollback, S3).
 * The current state is appended as a new MANUAL version, so restoring is
 * itself reversible and no user edit is ever destroyed.
 */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string; versionNo: string }> }
) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id, versionNo } = await params;
    const site = await getSiteForOwnerOrAdmin(id, guard.user);
    if (!site) throw new Error("SITE_NOT_FOUND");

    const n = Number(versionNo);
    if (!Number.isInteger(n) || n < 1) throw new Error("VERSION_NOT_FOUND");

    const result = await restoreVersion(id, n);
    return ok({ restored: true, ...result });
  } catch (e) {
    return errorResponse(e);
  }
}
