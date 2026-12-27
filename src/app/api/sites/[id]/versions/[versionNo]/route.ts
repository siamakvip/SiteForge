import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { getSiteForEditor, getSiteForManager } from "@/modules/builder/site-service";
import { getVersionDetail, renameVersion } from "@/modules/builder/versioning";

/**
 * Phase 5 (advanced versioning): single stored version.
 * - GET  → full detail incl. the sanitized spec (read-only version preview data).
 * - PATCH → name/clear the version label (milestone naming).
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; versionNo: string }> }
) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id, versionNo } = await params;
    const site = await getSiteForEditor(id, guard.user);
    if (!site) throw new Error("SITE_NOT_FOUND");

    const n = Number(versionNo);
    if (!Number.isInteger(n) || n < 1) throw new Error("VERSION_NOT_FOUND");

    return ok(await getVersionDetail(id, n));
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; versionNo: string }> }
) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id, versionNo } = await params;
    const site = await getSiteForManager(id, guard.user);
    if (!site) throw new Error("SITE_NOT_FOUND");

    const n = Number(versionNo);
    if (!Number.isInteger(n) || n < 1) throw new Error("VERSION_NOT_FOUND");

    const body = (await req.json().catch(() => null)) as { label?: unknown } | null;
    const label = typeof body?.label === "string" ? body.label : null;
    return ok(await renameVersion(id, n, label));
  } catch (e) {
    return errorResponse(e);
  }
}
