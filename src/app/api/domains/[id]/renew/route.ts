import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { allow } from "@/lib/rate-limit";
import { createRenewOrder } from "@/modules/domains/order-service";

/** POST /api/domains/[id]/renew — renewal order + checkout (spec §2-E). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;

  if (!allow(`dom-renew:${guard.user.id}`, 10, 60 * 60_000)) {
    return bad("Too many renewal attempts. Please wait a bit.", 429, "RATE_LIMITED");
  }

  const body = (await req.json().catch(() => ({}))) as { years?: unknown; growthEventId?: unknown } | null;
  if (body?.years !== undefined && (typeof body.years !== "number" || body.years < 1 || body.years > 10)) {
    return bad("Years must be 1–10.", 400, "DOMAIN_YEARS_INVALID");
  }
  const growthEventId =
    typeof body?.growthEventId === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(body.growthEventId)
      ? body.growthEventId
      : undefined;

  try {
    const outcome = await createRenewOrder({
      userId: guard.user.id,
      role: guard.user.role,
      domainId: id,
      years: typeof body?.years === "number" ? body.years : undefined,
      growthEventId,
    });
    return ok(outcome);
  } catch (e) {
    return errorResponse(e);
  }
}
