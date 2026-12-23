import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { getSiteForOwnerOrAdmin } from "@/modules/builder/site-service";
import { listVersions } from "@/modules/builder/versioning";

/** Spec version ledger for a site (newest first). Owner/admin only. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const site = await getSiteForOwnerOrAdmin(id, guard.user);
    if (!site) throw new Error("SITE_NOT_FOUND");

    return ok(await listVersions(id));
  } catch (e) {
    return errorResponse(e);
  }
}
