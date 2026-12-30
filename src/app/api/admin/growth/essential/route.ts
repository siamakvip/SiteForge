// Admin: Essential-offer oversight (0.18.0) — every essential offer with its
// documented reason and its 7-day served share. Read-only: turning essential
// on/off happens through the regular offer PATCH (which validates the type
// gate + required reason and writes the audit trail).

import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { essentialOffersAdmin } from "@/modules/growth/service";

export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  try {
    return ok(await essentialOffersAdmin());
  } catch (e) {
    return errorResponse(e);
  }
}
