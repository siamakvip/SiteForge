import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import { getSiteForOwnerOrAdmin, parseSpec } from "@/modules/builder/site-service";
import { enqueueBuild } from "@/modules/builder/runner";
import { allow } from "@/lib/rate-limit";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  // Build runs cost quota + CPU — 20 per user per 5 minutes.
  if (!allow(`build:${guard.user.id}`, 20, 5 * 60_000)) {
    return bad("Too many builds in a short time. Please wait a few minutes.", 429);
  }

  try {
    const { id } = await params;
    const site = await getSiteForOwnerOrAdmin(id, guard.user);
    if (!site) throw new Error("SITE_NOT_FOUND");
    // Management essentials: report the precise reason for deleted sites
    // (admin path — owners 404 above) before the generic status gate.
    if (site.status === "DELETED") throw new Error("SITE_DELETED");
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
