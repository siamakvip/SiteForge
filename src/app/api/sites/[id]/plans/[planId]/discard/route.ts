import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { rejectChangePlan } from "@/modules/builder/site-service";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string; planId: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { planId } = await params;
    await rejectChangePlan(planId, guard.user);
    return ok({ discarded: true });
  } catch (e) {
    return errorResponse(e);
  }
}
