import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { mockCheckout } from "@/modules/billing/billing-service";
import { bad, ok } from "@/lib/api";

export async function POST(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as { planSlug?: string } | null;
  if (!body?.planSlug) return bad("planSlug is required.");

  try {
    const result = await mockCheckout(guard.user.id, body.planSlug);
    return ok(result);
  } catch (e) {
    if (e instanceof Error && e.message === "PLAN_NOT_FOUND") {
      return bad("Plan not found.", 404);
    }
    return bad("Checkout failed. Please try again.", 500);
  }
}
