import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { getSiteForEditor, getSiteForManager } from "@/modules/builder/site-service";
import { enqueuePlanJob } from "@/modules/builder/plan-runner";
import { assertJobStartAllowed } from "@/modules/ai-gateway/quota";
import { db } from "@/lib/db";

/** Latest PLAN job (status + phases) for the /planning progress page. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const site = await getSiteForEditor(id, guard.user);
    if (!site) throw new Error("SITE_NOT_FOUND");

    const job = await db.buildJob.findFirst({
      where: { siteId: id, type: "PLAN" },
      orderBy: { createdAt: "desc" },
    });

    if (!job) return ok({ job: null, siteStatus: site.status });

    // jsonb columns arrive parsed — just validate shapes.
    const phases = Array.isArray(job.phasesJson)
      ? (job.phasesJson as { key: string; label: string; status: string }[])
      : [];
    const result = job.resultJson && typeof job.resultJson === "object" && !Array.isArray(job.resultJson)
      ? (job.resultJson as Record<string, unknown>)
      : null;

    return ok({
      job: {
        id: job.id,
        type: job.type,
        status: job.status,
        phases,
        result,
        createdAt: job.createdAt,
        updatedAt: job.updatedAt,
      },
      siteStatus: site.status,
    });
  } catch (e) {
    return errorResponse(e);
  }
}

/**
 * (Re-)enqueue a PLAN job for an existing site.
 * - Used by the Retry button on /planning after a FAILED plan job.
 * - Used by "Regenerate plan" on the plan page (the site keeps its content;
 *   on failure the job is FAILED and the previous status is restored — the
 *   site is never deleted here).
 * Quota uses the soft-overdraft policy (quota.ts): a depleted quota no
 * longer blocks job starts while the admin-configured overage grace remains
 * — the job runs to completion and every over-quota call is metered
 * (AiCall.overdraft=true) so the admin can size quotas from real data.
 */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const site = await getSiteForManager(id, guard.user);
    if (!site) throw new Error("SITE_NOT_FOUND");
    if (site.status === "BUILDING") throw new Error("BUILD_IN_PROGRESS");

    await assertJobStartAllowed(guard.user.id);

    const job = await enqueuePlanJob(id, guard.user.id);
    return ok({ jobId: job.id });
  } catch (e) {
    return errorResponse(e);
  }
}
