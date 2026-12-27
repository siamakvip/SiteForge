import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { startCheckout } from "@/modules/billing/payment-gateway";

/**
 * Phase 4: provider-aware checkout. Mock → instant activation (previous
 * behavior); Zarinpal → {mode:"redirect", redirectUrl} and the client jumps
 * to the gateway. Errors are coded (PLAN_NOT_FOUND / PAYMENT_NOT_CONFIGURED /
 * PAYMENT_GATEWAY_ERROR) so the UI can show a precise message.
 */
export async function POST(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as { planSlug?: string } | null;
  if (!body?.planSlug) return errorResponse(new Error("PLAN_NOT_FOUND"));

  try {
    const result = await startCheckout(guard.user.id, body.planSlug);
    return ok(result);
  } catch (e) {
    return errorResponse(e);
  }
}
