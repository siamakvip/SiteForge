import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { upsertBillingProfile } from "@/modules/finance/admin";
import { db } from "@/lib/db";

/** GET /api/billing/v2/profile — the caller's billing profile. */
export async function GET() {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const profile = await db.billingProfile.findUnique({ where: { userId: guard.user.id } });
  return ok({ profile });
}

/** PUT /api/billing/v2/profile — upsert own billing identity. */
export async function PUT(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return bad("invalid body", 400, "FIN_PROFILE_INVALID");
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);
  try {
    const profile = await upsertBillingProfile(guard.user.id, {
      type: body.type === "BUSINESS" ? "BUSINESS" : body.type === "INDIVIDUAL" ? "INDIVIDUAL" : undefined,
      fullName: str(body.fullName),
      companyTaxId: str(body.companyTaxId),
      billingEmail: str(body.billingEmail),
      phone: str(body.phone),
      country: str(body.country),
      addressLine1: str(body.addressLine1),
      addressLine2: str(body.addressLine2),
      city: str(body.city),
      state: str(body.state),
      postalCode: str(body.postalCode),
      preferredLanguage: str(body.preferredLanguage),
      preferredCurrency: str(body.preferredCurrency),
    });
    return ok({ profile });
  } catch (e) {
    return errorResponse(e);
  }
}
