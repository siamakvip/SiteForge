// AI support chat — the single endpoint for the support page AND the
// floating widget (product decision: both surfaces share one ACTIVE
// conversation so the user's support history never forks).
//
// GET  → overview: enabled flag, active conversation, messages, quota,
//        guard state (strikes). Drives the UI's initial render.
// POST → one user message through the full defensive pipeline
//        (modules/support/service.ts).

import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import {
  getSupportOverview,
  getConversationMessages,
  handleSupportMessage,
  startNewConversation,
} from "@/modules/support/service";

export async function GET(req: Request) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const requestedId = searchParams.get("conversationId");
    const overview = await getSupportOverview(guard.user.id);

    // Explicit conversationId (history view) wins over the active one.
    const conversationId = requestedId ?? overview.conversation?.id ?? null;
    const messages = conversationId ? ((await getConversationMessages(guard.user.id, conversationId)) ?? []) : [];

    return ok({
      ...overview,
      conversationId,
      messages: messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        flagged: m.flagged,
        createdAt: m.createdAt,
      })),
    });
  } catch (e) {
    return errorResponse(e);
  }
}

type ChatBody = { message?: string; conversationId?: string; siteId?: string };

export async function POST(req: Request) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const body = (await req.json().catch(() => null)) as ChatBody | null;
    const message = typeof body?.message === "string" ? body.message : "";
    if (!message.trim()) return ok({ error: "Empty message." }, 400);

    // Suspended users get the generic auth-style refusal (same as elsewhere).
    if (guard.user.suspended) return ok({ error: "Account suspended." }, 403);

    const result = await handleSupportMessage({
      userId: guard.user.id,
      userName: guard.user.name,
      userEmail: guard.user.email,
      message,
      conversationId: typeof body?.conversationId === "string" ? body.conversationId : null,
      siteId: typeof body?.siteId === "string" ? body.siteId : null,
    });
    return ok(result);
  } catch (e) {
    return errorResponse(e);
  }
}

// POST /api/support/chat/new is routed by new/route.ts; DELETE here would be
// wrong (conversations are never deleted — they ARE the support history).
