import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { db } from "@/lib/db";

/** GET /api/admin/finance/invoices — all invoices with filters. */
export async function GET(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  try {
    const status = req.nextUrl.searchParams.get("status")?.trim() ?? "";
    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    const take = Math.min(Number(req.nextUrl.searchParams.get("take") ?? 200) || 200, 500);
    const invoices = await db.invoice.findMany({
      where: {
        ...(status ? { status: status as never } : {}),
        ...(q
          ? {
              OR: [
                { invoiceNumber: { contains: q, mode: "insensitive" as never } },
                { userId: { in: await userIdsMatching(q) } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take,
    });
    const usersById = await usersFor(invoices.map((i) => i.userId));
    return ok({
      invoices: invoices.map((i) => ({
        id: i.id,
        invoiceNumber: i.invoiceNumber,
        status: i.status,
        currency: i.currency,
        totalMinor: i.totalMinor.toString(),
        paidMinor: i.paidMinor.toString(),
        remainingMinor: i.remainingMinor.toString(),
        issuedAt: i.issuedAt?.toISOString() ?? null,
        dueAt: i.dueAt?.toISOString() ?? null,
        user: usersById.get(i.userId) ?? null,
      })),
    });
  } catch (e) {
    return errorResponse(e);
  }
}

/** userId contains-email lookup (Invoice has no user relation — plain ref). */
async function userIdsMatching(q: string): Promise<string[]> {
  const users = await db.user.findMany({ where: { email: { contains: q, mode: "insensitive" as never } }, select: { id: true } });
  return users.map((u) => u.id);
}

async function usersFor(ids: string[]): Promise<Map<string, { id: string; email: string }>> {
  const users = await db.user.findMany({ where: { id: { in: ids } }, select: { id: true, email: true } });
  return new Map(users.map((u) => [u.id, u]));
}
