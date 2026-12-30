import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { cancelOrder } from "@/modules/finance/orders";

/** POST /api/billing/v2/orders/[id]/cancel — customer cancel while unpaid. */
export async function POST(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await ctx.params;
  try {
    await cancelOrder(id, guard.user.id, guard.user.role);
    return ok({ cancelled: true });
  } catch (e) {
    return errorResponse(e);
  }
}
