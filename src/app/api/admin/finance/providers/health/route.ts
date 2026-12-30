import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { checkProviderHealth } from "@/modules/finance/admin";

/** POST /api/admin/finance/providers/health {providerKey} — live probe. */
export async function POST(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.providerKey !== "string") return bad("providerKey required", 400, "FIN_PROVIDER_INVALID");
  try {
    const result = await checkProviderHealth({ id: guard.user.id, role: guard.user.role }, body.providerKey);
    return ok(result);
  } catch (e) {
    return errorResponse(e);
  }
}
