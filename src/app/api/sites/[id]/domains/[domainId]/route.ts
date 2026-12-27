import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { removeDomain } from "@/modules/publish/domains";

/** DELETE — disconnect a custom domain (owner/admin). */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; domainId: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id, domainId } = await params;
    await removeDomain(id, domainId, guard.user);
    return ok({ success: true });
  } catch (e) {
    return errorResponse(e);
  }
}
