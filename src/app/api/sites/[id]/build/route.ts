import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { getSiteForOwnerOrAdmin, parseSpec } from "@/modules/builder/site-service";
import { enqueueBuild } from "@/modules/builder/runner";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const site = await getSiteForOwnerOrAdmin(id, guard.user);
    if (!site) throw new Error("SITE_NOT_FOUND");
    const spec = await parseSpec(site);
    if (!spec) throw new Error("SITE_HAS_NO_SPEC");
    if (site.status !== "READY") {
      // Only allow builds from PLANNING (post-confirm) or FAILED (retry).
      if (site.status !== "PLANNING" && site.status !== "FAILED") {
        throw new Error("BUILD_NOT_ALLOWED");
      }
    }
    const job = await enqueueBuild(id, guard.user.id, "BUILD");
    return ok({ jobId: job.id });
  } catch (e) {
    return errorResponse(e);
  }
}
