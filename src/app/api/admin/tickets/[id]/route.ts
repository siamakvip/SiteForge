// Admin support ticket detail — fetch full context snapshot + update status.
//
// Resolution + learning loop: when an admin resolves an ai_escalation ticket
// with an answer, the (last user question → admin answer) pair lands in the
// SupportKnowledgeEntry table as a DRAFT (support/knowledge.ts). Approval in
// /admin/knowledge promotes it into the agent's prompt. ABUSE tickets never
// teach — their "questions" are attacks.

import { requireApiAdmin } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";
import { learnFromResolution } from "@/modules/support/knowledge";
import type { TicketStatus } from "@/generated/prisma/client";

const TICKET_STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED"];

type RouteParams = { params: Promise<{ id: string }> };

type EscalationContext = {
  source?: string;
  kind?: string;
  transcript?: { role?: string; content?: string }[];
};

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
    const body = (await req.json().catch(() => null)) as
      | { status?: string; resolution?: string }
      | null;
    if (!body?.status || !TICKET_STATUSES.includes(body.status)) {
      throw new Error("INVALID_TICKET_STATUS");
    }
    const resolution = typeof body.resolution === "string" ? body.resolution.trim().slice(0, 5000) : undefined;

    const ticket = await db.supportTicket.update({
      where: { id },
      data: {
        status: body.status as TicketStatus,
        ...(resolution != null ? { resolution } : {}),
      },
    });

    // --- learning loop hook ---
    // Only ai_escalation tickets teach, only when the admin actually typed an
    // answer, and only on RESOLVED (IN_PROGRESS notes don't finalize knowledge).
    const learned = await maybeLearnFromTicket(ticket.id);

    return ok({ ticket: { id: ticket.id, status: ticket.status, resolution: ticket.resolution }, learned });
  } catch (e) {
    return errorResponse(e);
  }
}

/**
 * Creates/refreshes the DRAFT knowledge entry for a resolved ai_escalation
 * ticket. Best-effort: a learning failure must never fail the status change.
 */
async function maybeLearnFromTicket(
  ticketId: string
): Promise<{ status: string } | null> {
  try {
    const ticket = await db.supportTicket.findUnique({
      where: { id: ticketId },
      select: { status: true, resolution: true, contextJson: true },
    });
    if (!ticket || ticket.status !== "RESOLVED" || !ticket.resolution.trim()) return null;

    const ctx = ticket.contextJson as EscalationContext | null;
    if (!ctx || ctx.source !== "ai_escalation") return null;
    if (ctx.kind === "ABUSE") return null; // attacks teach nothing

    // The QUESTION half = the last USER message in the escalation transcript.
    const transcript = Array.isArray(ctx.transcript) ? ctx.transcript : [];
    const lastUser = [...transcript].reverse().find((m) => m?.role === "user" && typeof m.content === "string");
    if (!lastUser?.content?.trim()) return null;

    const result = await learnFromResolution({
      question: lastUser.content,
      answer: ticket.resolution,
      source: "TICKET",
      sourceTicketId: ticketId,
    });
    return result.status === "ignored" ? null : { status: result.status };
  } catch {
    return null; // observability path — never block ticket resolution
  }
}
