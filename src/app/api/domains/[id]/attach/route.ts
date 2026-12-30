import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { db } from "@/lib/db";
import { withSiteLock } from "@/modules/jobs/queue";
import { getDomainForActor } from "@/modules/domains/order-service";
import { recordDomainEvent, DOMAIN_EVENT_TYPES } from "@/modules/domains/events";

/**
 * POST /api/domains/[id]/attach — connect a REGISTERED domain asset to one of
 * the customer's sites (body: { siteId }) or detach (body: { siteId: null }).
 *
 * A platform-registered domain needs NO TXT verification: we control
 * registration + nameservers, so the SiteDomain row is born VERIFIED and the
 * middleware host-bridge routes it immediately. The asset itself is
 * independent — deleting the site cascades the SiteDomain row but the
 * ManagedDomain asset survives (owner keeps it, spec §6).
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;

  const body = (await req.json().catch(() => null)) as { siteId?: unknown } | null;
  if (!body) return bad("body required.", 400, "INVALID_PAYLOAD");

  try {
    const domain = await getDomainForActor(id, { id: guard.user.id, role: guard.user.role });
    if (domain.status !== "ACTIVE") return bad("Only ACTIVE domains can be attached.", 409, "DOMAIN_NOT_ACTIVE");

    const siteId = typeof body.siteId === "string" ? body.siteId : null;

    if (siteId === null) {
      // Detach (keeps the asset).
      const existing = await db.siteDomain.findFirst({ where: { domainId: domain.id, site: { ownerId: guard.user.id } } });
      if (existing) {
        await db.siteDomain.delete({ where: { id: existing.id } });
        await recordDomainEvent({ domainId: domain.id, actorId: guard.user.id, actorRole: guard.user.role, type: DOMAIN_EVENT_TYPES.DETACHED, detail: { siteId: existing.siteId } });
      }
      return ok({ attached: false });
    }

    const site = await db.site.findUnique({ where: { id: siteId } });
    if (!site || site.ownerId !== guard.user.id) {
      // Not the owner → same answer as "not found" (no site enumeration).
      return bad("Site not found.", 404, "SITE_NOT_FOUND");
    }

    await withSiteLock(site.id, async (tx) => {
      // Remove OUR previous connection for this domain (if any). A row owned
      // by ANOTHER user (TXT-verified before registration) must not be
      // silently destroyed — the create below fails on the unique host and we
      // surface a 409 instead.
      await tx.siteDomain.deleteMany({ where: { domain: domain.name, site: { ownerId: guard.user.id } } });
      try {
        await tx.siteDomain.create({
          data: {
            siteId: site.id,
            domain: domain.name,
            status: "VERIFIED",
            verificationToken: `sf-managed-${domain.id}`,
            verifiedAt: new Date(),
            domainId: domain.id,
          },
        });
      } catch (e) {
        if (typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002") {
          throw Object.assign(new Error("DOMAIN_TAKEN"), { code: "DOMAIN_TAKEN" });
        }
        throw e;
      }
    });
    await recordDomainEvent({ domainId: domain.id, actorId: guard.user.id, actorRole: guard.user.role, type: DOMAIN_EVENT_TYPES.ATTACHED, detail: { siteId: site.id } });
    return ok({ attached: true, siteId: site.id, domain: domain.name });
  } catch (e) {
    return errorResponse(e);
  }
}
