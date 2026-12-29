import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { applyChangePlan } from "@/modules/builder/site-service";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string; planId: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id, planId } = await params;
    if (planId === "") throw new Error("PLAN_NOT_FOUND");
    void id;
    const report = await applyChangePlan(planId, guard.user);
    return ok({
      applied: true,
      pages: report.spec.pages.length,
      contentTypes: report.spec.contentTypes?.length ?? 0,
      // Problem-11 fix: rejected ops are reported instead of being swallowed.
      opsApplied: report.applied,
      opsRejected: report.failed.map((f) => ({ type: f.type, reason: f.reason })),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
