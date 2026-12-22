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
    const spec = await applyChangePlan(planId, guard.user);
    return ok({
      applied: true,
      pages: spec.pages.length,
      contentTypes: spec.contentTypes?.length ?? 0,
    });
  } catch (e) {
    return errorResponse(e);
  }
}
