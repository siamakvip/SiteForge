import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { cancelActiveSubscription } from "@/modules/billing/payment-gateway";

/** Phase 4: owner cancels their ACTIVE subscription (renewal = new purchase). */
export async function POST(_req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const canceled = await cancelActiveSubscription(guard.user.id);
    return ok({ success: canceled });
  } catch (e) {
    return errorResponse(e);
  }
}
