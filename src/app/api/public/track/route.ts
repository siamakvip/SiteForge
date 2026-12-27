import type { NextRequest } from "next/server";
import { recordView } from "@/modules/analytics/views";

/**
 * Public analytics beacon (Phase 4). No auth by design — it is fired by
 * published sites for anonymous visitors. The service layer drops anything
 * that is not a published, non-deleted site and clamps/sanitizes all fields.
 */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as {
    publicSlug?: string;
    path?: string;
    referrer?: string;
  } | null;
  if (!body?.publicSlug || typeof body.publicSlug !== "string") {
    return new Response(null, { status: 204 });
  }
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0];
  try {
    await recordView(body.publicSlug, body.path, body.referrer, host);
  } catch {
    // Analytics must never surface errors to visitors.
  }
  return new Response(null, { status: 204 });
}
