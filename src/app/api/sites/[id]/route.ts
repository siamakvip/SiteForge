import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { deleteSite } from "@/modules/builder/site-service";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    await deleteSite(id, guard.user);
    return ok({ success: true });
  } catch (e) {
    return errorResponse(e);
  }
}
