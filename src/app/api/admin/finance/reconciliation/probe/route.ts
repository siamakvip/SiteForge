import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { probeProviderPayment } from "@/modules/finance/reconciliation";
import { syncTransaction } from "@/modules/finance/payments-core";

/**
 * POST /api/admin/finance/reconciliation/probe — compare internal vs provider
 * truth for one transaction; {sync:true} additionally runs the sync job logic.
 */
export async function POST(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.txId !== "string") return bad("txId required", 400, "FIN_TXN_INVALID");
  try {
    const probe = await probeProviderPayment(body.txId, { id: guard.user.id, role: guard.user.role });
    let synced: string | null = null;
    if (body.sync === true) {
      const action = await syncTransaction(body.txId);
      synced = action.action;
    }
    return ok({ probe, synced });
  } catch (e) {
    return errorResponse(e);
  }
}
