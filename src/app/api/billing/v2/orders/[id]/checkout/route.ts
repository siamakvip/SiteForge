import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { allow } from "@/lib/rate-limit";
import { startOrderCheckout } from "@/modules/finance/payments-core";
import { moneyFromJson } from "@/modules/finance/currency";

/**
 * POST /api/billing/v2/orders/[id]/checkout — start/resume a checkout.
 * Body: { method:"provider", providerKey? } | { method:"wallet" }
 *     | { method:"split", providerKey, walletPortionMinor }
 * Failover is only honored for NEW attempts (spec §6): an unresolved
 * checkout on another provider is refused with FIN_CHECKOUT_PENDING.
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await ctx.params;

  if (!allow(`fin-checkout:${guard.user.id}`, 20, 60 * 60_000)) {
    return bad("Too many checkout attempts. Please wait a bit.", 429, "RATE_LIMITED");
  }

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const method = body?.method;
  try {
    if (method === "wallet") {
      const outcome = await startOrderCheckout({ id: guard.user.id, role: guard.user.role }, id, { method: "wallet" });
      return ok(outcome);
    }
    if (method === "provider") {
      const outcome = await startOrderCheckout(
        { id: guard.user.id, role: guard.user.role },
        id,
        { method: "provider", providerKey: typeof body?.providerKey === "string" ? body.providerKey : undefined }
      );
      return ok(outcome);
    }
    if (method === "split") {
      if (typeof body?.providerKey !== "string") return bad("split requires providerKey", 400, "FIN_SPLIT_INVALID");
      const portion = moneyFromJson(body?.walletPortionMinor, "walletPortionMinor");
      const outcome = await startOrderCheckout({ id: guard.user.id, role: guard.user.role }, id, {
        method: "split",
        providerKey: body.providerKey,
        walletPortionMinor: portion,
      });
      return ok(outcome);
    }
    return bad('method must be "provider" | "wallet" | "split"', 400, "FIN_METHOD_INVALID");
  } catch (e) {
    return errorResponse(e);
  }
}
