// Admin support ticket detail — fetch full context snapshot + update status.

import { requireApiAdmin } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";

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
    try {
      context = ticket.contextJson ? (JSON.parse(ticket.contextJson) as Record<string, unknown>) : null;
    } catch { /* keep null */ }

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
      data: { status: body.status },
    });
    return ok({ ticket: { id: ticket.id, status: ticket.status } });
  } catch (e) {
    return errorResponse(e);
  }
}
