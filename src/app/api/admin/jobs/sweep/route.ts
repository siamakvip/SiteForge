// Admin ops endpoint (Phase 3, roadmap — runbook lever): run the orphan-job
// sweep on demand. Normally the queue sweeps at boot and on an interval; this
// endpoint exists for "a job looks stuck" support cases and for the Phase 3
// acceptance check (kill → restart → sweep ⇒ no orphan left).

import { requireApiAdmin } from "@/lib/auth";
import { sweepOrphans, getQueueMetrics } from "@/modules/jobs/queue";
import { ok, errorResponse } from "@/lib/api";

export async function POST() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  try {
    const sweep = await sweepOrphans();
    return ok({ sweep, metrics: await getQueueMetrics() });
  } catch (e) {
    return errorResponse(e);
  }
}
