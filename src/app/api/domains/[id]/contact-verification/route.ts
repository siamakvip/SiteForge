import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { resolveDomainAdapter, requireAdapter } from "@/modules/domains/adapters";
import { getDomainForActor } from "@/modules/domains/order-service";
import { recordDomainEvent, DOMAIN_EVENT_TYPES } from "@/modules/domains/events";
import type { ContactVerificationStatus } from "@/modules/domains/types";

/**
 * GET /api/domains/[id]/contact-verification — registrant email verification
 * state straight from the registrar (Vercel: unverified → clientHold after
 * 15 days; the verification email goes to the registrant address).
 * Owner/admin only; synchronous provider read. An UNVERIFIED result is
 * recorded as a WARNING event (audit trail of the clientHold risk).
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;

  try {
    const domain = await getDomainForActor(id, { id: guard.user.id, role: guard.user.role });

    const resolution = await resolveDomainAdapter();
    if (!resolution.ok) {
      return errorResponse(Object.assign(new Error(resolution.error), { code: resolution.error }));
    }
    const adapter = requireAdapter(resolution);
    if (!adapter.getContactVerification || !adapter.capabilities.has("contactVerification")) {
      return bad("Provider does not expose contact verification.", 501, "DOMAIN_CONTACT_VERIFICATION_UNSUPPORTED");
    }

    const status: ContactVerificationStatus = await adapter.getContactVerification(domain.name);
    if (status.verified === false) {
      await recordDomainEvent({
        domainId: domain.id,
        actorId: guard.user.id,
        actorRole: guard.user.role,
        type: DOMAIN_EVENT_TYPES.WARNING,
        detail: {
          message: "registrant contact email NOT verified — clientHold risk",
          verifyBy: status.verifyBy ?? null,
          // never store the email itself (PII minimization)
        },
      });
    }
    return ok({
      verified: status.verified,
      verifyBy: status.verifyBy ?? null,
      email: status.email ?? null,
      note: status.note ?? null,
      checkedAt: new Date().toISOString(),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
