// Admin support-knowledge entry — edit / approve / archive / delete.

import { requireApiAdmin } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { adminUpdateKnowledge, adminDeleteKnowledge } from "@/modules/support/knowledge";

const STATUSES = ["DRAFT", "APPROVED", "ARCHIVED"] as const;
type Status = (typeof STATUSES)[number];

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: RouteParams) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const body = (await req.json().catch(() => null)) as
      | { question?: string; answer?: string; status?: string }
      | null;
    if (!body) throw new Error("INVALID_INPUT");
    const status =
      body.status && (STATUSES as readonly string[]).includes(body.status)
        ? (body.status as Status)
        : undefined;
    const entry = await adminUpdateKnowledge(id, {
      question: body.question,
      answer: body.answer,
      status,
    });
    return ok({ entry });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    await adminDeleteKnowledge(id);
    return ok({ deleted: id });
  } catch (e) {
    return errorResponse(e);
  }
}
