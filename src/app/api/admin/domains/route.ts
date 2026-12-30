import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { db } from "@/lib/db";
import { grossMarginCents } from "@/modules/domains/pricing";

/**
 * GET /api/admin/domains — fleet list with filters + gross margins.
 * Query: q (name/email contains), provider, status, take.
 */
export async function GET(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  const provider = req.nextUrl.searchParams.get("provider")?.trim() ?? "";
  const status = req.nextUrl.searchParams.get("status")?.trim() ?? "";
  const take = Math.min(Number(req.nextUrl.searchParams.get("take") ?? 200) || 200, 500);

  try {
    const domains = await db.managedDomain.findMany({
      where: {
        ...(provider ? { provider } : {}),
        ...(status ? { status: status as never } : {}),
        ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" as never } }, { owner: { email: { contains: q, mode: "insensitive" as never } } }] } : {}),
      },
      orderBy: { createdAt: "desc" },
      take,
      select: {
        id: true, name: true, unicodeName: true, tld: true, status: true, provider: true,
        registeredAt: true, expiresAt: true, autoRenew: true, purchasePriceUsdCents: true,
        salePriceUsdCents: true, currency: true, lastSyncAt: true, lastOpAt: true, createdAt: true,
        owner: { select: { id: true, email: true, name: true } },
        _count: { select: { orders: true, events: true } },
      },
    });

    const rows = domains.map((d) => ({
      ...d,
      grossMarginUsdCents: d.purchasePriceUsdCents !== null && d.salePriceUsdCents !== null
        ? grossMarginCents(d.salePriceUsdCents, d.purchasePriceUsdCents)
        : null,
    }));

    const [total, byStatus] = await Promise.all([
      db.managedDomain.count(),
      db.managedDomain.groupBy({ by: ["status"], _count: { _all: true } }),
    ]);
    return ok({ domains: rows, total, byStatus: byStatus.map((s) => ({ status: s.status, count: s._count._all })) });
  } catch (e) {
    return errorResponse(e);
  }
}
