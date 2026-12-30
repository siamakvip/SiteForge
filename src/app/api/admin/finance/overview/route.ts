import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { financeOverview } from "@/modules/finance/admin";

/** GET /api/admin/finance/overview — dashboard metrics (explicit definitions). */
export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  try {
    return ok(await financeOverview());
  } catch (e) {
    return errorResponse(e);
  }
}
