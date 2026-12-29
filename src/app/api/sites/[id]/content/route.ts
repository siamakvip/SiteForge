import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import { updateContentTypeItems } from "@/modules/builder/site-service";

/**
 * Content manager persistence. Body: { typeName, items } — full replacement of
 * the item list for one content type (simple + atomic).
 */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const body = (await req.json().catch(() => null)) as
      | { typeName?: string; items?: unknown }
      | null;
    const typeName = body?.typeName;
    if (typeof typeName !== "string" || !typeName) return bad("typeName is required.");
    if (!Array.isArray(body?.items)) return bad("items array is required.");
    const items = (body!.items as unknown[]).filter(
      (i): i is Record<string, unknown> => typeof i === "object" && i !== null
    ).slice(0, 200);

    const ct = await updateContentTypeItems(id, guard.user, typeName, items);
    return ok({ contentType: { name: ct.name, label: ct.label, count: ct.items.length } });
  } catch (e) {
    return errorResponse(e);
  }
}
