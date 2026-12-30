import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { replayEvent } from "@/modules/finance/webhooks";

/** POST /api/admin/finance/events/replay {eventId} — safe DLQ replay. */
export async function POST(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.eventId !== "string") return bad("eventId required", 400, "FIN_EVENT_INVALID");
  try {
    const result = await replayEvent(body.eventId, { id: guard.user.id, role: guard.user.role });
    return ok(result);
  } catch (e) {
    return errorResponse(e);
  }
}
