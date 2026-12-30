import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { listProviderConfigs, upsertProviderConfig } from "@/modules/finance/admin";

/**
 * GET  /api/admin/finance/providers — configs with MASKED credentials only.
 * PUT  /api/admin/finance/providers — upsert (credentials encrypted at rest;
 *      empty string fields = keep the existing secret — masked-UI pattern).
 */
export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  try {
    return ok({ providers: await listProviderConfigs() });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PUT(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.providerKey !== "string") return bad("providerKey required", 400, "FIN_PROVIDER_INVALID");
  const strRecord = (v: unknown): Record<string, string> | undefined => {
    if (v === null || v === undefined || typeof v !== "object") return undefined;
    const out: Record<string, string> = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (typeof val === "string") out[k] = val;
    }
    return out;
  };
  try {
    await upsertProviderConfig({ id: guard.user.id, role: guard.user.role }, {
      providerKey: body.providerKey,
      enabled: typeof body.enabled === "boolean" ? body.enabled : undefined,
      mode: body.mode === "live" ? "live" : body.mode === "test" ? "test" : undefined,
      credentials: strRecord(body.credentials),
      currencies: Array.isArray(body.currencies) ? (body.currencies as string[]) : undefined,
      priority: typeof body.priority === "number" ? body.priority : undefined,
    });
    return ok({ updated: true });
  } catch (e) {
    return errorResponse(e);
  }
}
