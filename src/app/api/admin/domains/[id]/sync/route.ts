import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { reconcileDomain } from "@/modules/domains/lifecycle";

/** POST /api/admin/domains/[id]/sync — reconciliation against the provider. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const { id } = await params;

  try {
    const result = await reconcileDomain(id, { id: guard.user.id, role: "ADMIN" });
    return ok(result);
  } catch (e) {
    return errorResponse(e);
  }
}
