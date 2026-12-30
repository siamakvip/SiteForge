import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { db } from "@/lib/db";
import { getDomainForActor, setAutoRenew, maskDomainForClient } from "@/modules/domains/order-service";

/** GET /api/domains/[id] — asset detail + last 100 events (owner or admin). */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;

  try {
    const domain = await getDomainForActor(id, { id: guard.user.id, role: guard.user.role });
    const events = await db.domainEvent.findMany({
      where: { domainId: id },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, type: true, detailJson: true, actorRole: true, createdAt: true },
    });
    const orders = await db.domainOrder.findMany({
      where: { domainId: id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, action: true, status: true, periodYears: true, salePriceUsdCents: true, purchasePriceUsdCents: true, errorCode: true, createdAt: true, completedAt: true },
    });
    return ok({ domain: maskDomainForClient(domain), events, orders });
  } catch (e) {
    return errorResponse(e);
  }
}

/** PATCH /api/domains/[id] — { autoRenew: boolean } (provider-synced). */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;

  const body = (await req.json().catch(() => null)) as { autoRenew?: unknown } | null;
  if (!body || typeof body.autoRenew !== "boolean") return bad("autoRenew boolean is required.", 400, "INVALID_PAYLOAD");

  try {
    await setAutoRenew(id, { id: guard.user.id, role: guard.user.role }, body.autoRenew);
    return ok({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
