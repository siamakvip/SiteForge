// Admin support ticket detail — fetch full context snapshot + update status.

import { requireApiAdmin } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";
import type { TicketStatus } from "@/generated/prisma/client";

const TICKET_STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED"];

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: RouteParams) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const ticket = await db.supportTicket.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        site: { select: { id: true, name: true, slug: true } },
      },
    });
    if (!ticket) throw new Error("TICKET_NOT_FOUND");

    let context: Record<string, unknown> | null = null;
    if (ticket.contextJson && typeof ticket.contextJson === "object" && !Array.isArray(ticket.contextJson)) {
      // contextJson is jsonb — arrives parsed.
      context = ticket.contextJson as Record<string, unknown>;
    }

    return ok({ ticket: { ...ticket, context } });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PATCH(req: Request, { params }: RouteParams) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const body = (await req.json().catch(() => null)) as { status?: string } | null;
    if (!body?.status || !TICKET_STATUSES.includes(body.status)) {
      throw new Error("INVALID_TICKET_STATUS");
    }
    const ticket = await db.supportTicket.update({
      where: { id },
      data: { status: body.status as TicketStatus },
    });
    return ok({ ticket: { id: ticket.id, status: ticket.status } });
  } catch (e) {
    return errorResponse(e);
  }
}
