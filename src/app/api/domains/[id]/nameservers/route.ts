import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { updateNameservers } from "@/modules/domains/order-service";

/** PUT /api/domains/[id]/nameservers — registrar-synced NS change. */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;

  const body = (await req.json().catch(() => null)) as { nameservers?: unknown } | null;
  if (!body) return bad("nameservers array is required.", 400, "NAMESERVERS_INVALID");

  try {
    const result = await updateNameservers(id, { id: guard.user.id, role: guard.user.role }, body.nameservers);
    return ok(result);
  } catch (e) {
    return errorResponse(e);
  }
}
