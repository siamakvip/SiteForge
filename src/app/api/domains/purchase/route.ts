import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { allow } from "@/lib/rate-limit";
import { createRegisterOrder } from "@/modules/domains/order-service";

/**
 * POST /api/domains/purchase — spec §2-C steps 1–9: fresh availability re-check,
 * fresh price, order snapshot, billing checkout. Returns either an instant
 * settle (mock provider, dev/sandbox) or a gateway redirect URL.
 * Body: { name, years?, contact{...}, autoRenew?, acceptTerms, languageCode? }
 */
export async function POST(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  // Purchase throttle: 5 per hour per user (money-touching endpoint).
  if (!allow(`dom-buy:${guard.user.id}`, 5, 60 * 60_000)) {
    return bad("Too many purchase attempts. Please wait a bit.", 429, "RATE_LIMITED");
  }

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.name !== "string" || body.acceptTerms !== true) {
    return bad("Domain name and terms acceptance are required.", 400, "DOMAIN_TERMS_REQUIRED");
  }
  // Growth attribution (fail-safe server-side claim — an invalid id never
  // blocks the purchase).
  const growthEventId =
    typeof body.growthEventId === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(body.growthEventId)
      ? body.growthEventId
      : undefined;

  try {
    const outcome = await createRegisterOrder({
      userId: guard.user.id,
      name: body.name,
      years: typeof body.years === "number" ? body.years : undefined,
      contact: (body.contact ?? {}) as Record<string, unknown>,
      autoRenew: typeof body.autoRenew === "boolean" ? body.autoRenew : undefined,
      acceptTerms: body.acceptTerms === true,
      languageCode: typeof body.languageCode === "string" ? body.languageCode : undefined,
      growthEventId,
    });
    return ok(outcome);
  } catch (e) {
    return errorResponse(e);
  }
}
