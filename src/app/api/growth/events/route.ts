// POST /api/growth/events — impression / click / dismiss beacons.
// Body: { eventId: string, type: "impression" | "click" | "dismiss" }
//
// The eventId is the SERVED event id the offer API handed out; the unique
// (servedEventId, type) index makes every interaction idempotent, so network
// retries and double-mounts can never double-count (spec §11).

import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, bad, errorResponse } from "@/lib/api";
import { allow } from "@/lib/rate-limit";
import { handleInteraction } from "@/modules/growth/service";
import { isInteractionType } from "@/modules/growth/tracking";

const TYPE_MAP: Record<string, "IMPRESSION" | "CLICK" | "DISMISSED"> = {
  impression: "IMPRESSION",
  click: "CLICK",
  dismiss: "DISMISSED",
};

export async function POST(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  if (!allow(`growth-events:${guard.user.id}`, 240, 60_000)) {
    return bad("Too many requests. Please slow down.", 429, "GROWTH_RATE_LIMITED");
  }

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const eventId = typeof body?.eventId === "string" ? body.eventId : "";
  const type = TYPE_MAP[typeof body?.type === "string" ? body.type : ""];

  if (!eventId || eventId.length > 64) {
    return bad("eventId is required.", 400, "GROWTH_EVENT_INVALID");
  }
  if (!isInteractionType(type)) {
    return bad('type must be "impression", "click" or "dismiss".', 400, "GROWTH_EVENT_INVALID");
  }

  try {
    const result = await handleInteraction({ userId: guard.user.id, eventId, type });
    const res = ok(result);
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  } catch (e) {
    return errorResponse(e);
  }
}
