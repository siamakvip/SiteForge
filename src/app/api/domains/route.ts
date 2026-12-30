import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { db } from "@/lib/db";
import { resolveDomainAdapter } from "@/modules/domains/adapters";

/**
 * GET /api/domains — the customer's domain ASSETS (independent of any site).
 * Contact PII is never serialized (spec §4: sensitive data is not logged/sent).
 */
export async function GET() {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const domains = await db.managedDomain.findMany({
      where: guard.user.role === "ADMIN" ? {} : { ownerId: guard.user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true, name: true, unicodeName: true, tld: true, status: true,
        provider: true, registeredAt: true, expiresAt: true, autoRenew: true,
        nameserversJson: true, dnsStatus: true, purchasePriceUsdCents: true,
        salePriceUsdCents: true, currency: true, lastSyncAt: true, lastOpAt: true,
        createdAt: true,
        siteDomains: { select: { id: true, siteId: true, domain: true, status: true } },
      },
    });
    return ok({ domains: domains.map((d) => ({ ...d, contactMasked: true })) });
  } catch (e) {
    return errorResponse(e);
  }
}

/** GET /api/domains also surfaces whether the feature is enabled at all. */
export async function HEAD() {
  const resolution = await resolveDomainAdapter().catch(() => null);
  return new Response(null, { status: resolution?.ok ? 200 : 503 });
}
