import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { initiateRefund } from "@/modules/finance/payments-core";
import { moneyFromJson } from "@/modules/finance/currency";

/**
 * POST /api/admin/finance/refunds — initiate a refund.
 * Body: { txId, amountMinor?(string|number), destination: "ORIGINAL_METHOD"|"WALLET", reason }
 * Over-refunds are refused by policy (never more than paid).
 */
export async function POST(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.txId !== "string") return bad("txId required", 400, "FIN_TXN_INVALID");
  const destination = body.destination === "WALLET" ? "WALLET" : "ORIGINAL_METHOD";
  try {
    const amountMinor = body.amountMinor !== undefined && body.amountMinor !== null ? moneyFromJson(body.amountMinor, "amountMinor") : undefined;
    const result = await initiateRefund({ id: guard.user.id, role: guard.user.role }, {
      txId: body.txId,
      amountMinor,
      destination,
      reason: typeof body.reason === "string" ? body.reason : undefined,
    });
    return ok(result);
  } catch (e) {
    return errorResponse(e);
  }
}
