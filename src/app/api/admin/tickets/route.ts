// Admin support tickets — list + status management.

import { requireApiAdmin } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";
import type { TicketStatus } from "@/generated/prisma/client";

const TICKET_STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED"];

export async function GET(req: Request) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const where = status && TICKET_STATUSES.includes(status) ? { status: status as TicketStatus } : {};

    const tickets = await db.supportTicket.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        user: { select: { id: true, name: true, email: true } },
        site: { select: { id: true, name: true, slug: true } },
      },
    });

    const openCount = await db.supportTicket.count({ where: { status: "OPEN" } });

    return ok({ tickets, openCount });
  } catch (e) {
    return errorResponse(e);
  }
}
