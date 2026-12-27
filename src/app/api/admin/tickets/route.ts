// Admin support tickets — list + status management.
//
// `?source=ai` filters AI escalations (contextJson.source = "ai_escalation",
// created by modules/support/escalation.ts) — the product decision was that
// tickets needing the admin's action stay in THIS list but must be separable
// from user-reported ones. The transcript in contextJson never reaches the
// client through the LIST endpoint: only the scalar `source` flag does; the
// detail endpoint (/api/admin/tickets/[id]) returns the full context.
// Source filtering happens in memory — the admin list is small (take 100)
// and the light flag avoids fragile jsonb path filters.

import { requireApiAdmin } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import type { TicketStatus } from "@/generated/prisma/client";

const TICKET_STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED"];

export async function GET(req: Request) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const source = searchParams.get("source"); // "" | "ai" | "user"

    const where: Prisma.SupportTicketWhereInput = {};
    if (status && TICKET_STATUSES.includes(status)) where.status = status as TicketStatus;

    const tickets = await db.supportTicket.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        user: { select: { id: true, name: true, email: true } },
        site: { select: { id: true, name: true, slug: true } },
      },
    });

    const isAi = (t: { contextJson: Prisma.JsonValue | null }) =>
      !!(t.contextJson && typeof t.contextJson === "object" && (t.contextJson as { source?: string }).source === "ai_escalation");

    const rows =
      source === "ai" ? tickets.filter(isAi) : source === "user" ? tickets.filter((t) => !isAi(t)) : tickets;

    const openCount = await db.supportTicket.count({ where: { status: "OPEN" } });

    return ok({
      tickets: rows.map((t) => ({
        ...t,
        contextJson: undefined,
        source: isAi(t) ? "ai" : "user",
      })),
      openCount,
    });
  } catch (e) {
    return errorResponse(e);
  }
}
