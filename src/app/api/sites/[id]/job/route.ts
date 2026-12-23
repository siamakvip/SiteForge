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

    let phases: { key: string; label: string; status: string }[] = [];
    let result: Record<string, unknown> | null = null;
    let log: { ts: string; phase: string; msg: string }[] = [];
    try {
      phases = JSON.parse(job.phasesJson);
    } catch { /* keep empty */ }
    try {
      result = job.resultJson ? JSON.parse(job.resultJson) : null;
    } catch { /* keep null */ }
    try {
      const parsedLog = JSON.parse(job.logJson) as unknown;
      if (Array.isArray(parsedLog)) log = parsedLog as typeof log;
    } catch { /* keep empty */ }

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
