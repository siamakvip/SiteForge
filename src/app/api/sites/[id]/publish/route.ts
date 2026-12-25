import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { setPublished } from "@/modules/publish/publish-service";

/** Phase 4 (S5): publish / unpublish a site (owner or admin). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as { publish?: boolean } | null;
  if (typeof body?.publish !== "boolean") {
    return errorResponse(new Error("INVALID_PAYLOAD"));
  }

  try {
    const { id } = await params;
    const result = await setPublished(id, guard.user, body.publish);
    return ok({ site: result });
  } catch (e) {
    return errorResponse(e);
  }
}
