import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { getSiteForOwnerOrAdmin } from "@/modules/builder/site-service";
import { db } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const site = await getSiteForOwnerOrAdmin(id, guard.user);
    if (!site) throw new Error("SITE_NOT_FOUND");

    const job = await db.buildJob.findFirst({
      where: { siteId: id },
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
    const log = Array.isArray(job.logJson) ? (job.logJson as { ts: string; phase: string; msg: string }[]) : [];

    return ok({
      job: {
        id: job.id,
        type: job.type,
        status: job.status,
        phases,
        result,
        log,
        createdAt: job.createdAt,
        updatedAt: job.updatedAt,
      },
      siteStatus: site.status,
    });
  } catch (e) {
    return errorResponse(e);
  }
}
