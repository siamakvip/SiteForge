import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { runReconciliation, resolveFinding } from "@/modules/finance/reconciliation";

/**
 * GET  /api/admin/finance/reconciliation — run all difference checks.
 * POST /api/admin/finance/reconciliation — resolve a finding WITH note
 *      (declarative + audited; never a silent mutation).
 */
export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  try {
    return ok(await runReconciliation());
  } catch (e) {
    return errorResponse(e);
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.code !== "string" || typeof body.subject !== "string") {
    return bad("code + subject required", 400, "FIN_RECON_INVALID");
  }
  try {
    const result = await resolveFinding({ id: guard.user.id, role: guard.user.role }, {
      code: body.code,
      subject: body.subject,
      action: typeof body.action === "string" ? body.action : "noted",
      note: typeof body.note === "string" ? body.note : "",
    });
    return ok(result);
  } catch (e) {
    return errorResponse(e);
  }
}
