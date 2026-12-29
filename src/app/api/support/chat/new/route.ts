// Start a fresh support conversation: archives the ACTIVE one (status
// CLOSED — history is preserved, never deleted) and returns the new id.

import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { startNewConversation } from "@/modules/support/service";

export async function POST() {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const conv = await startNewConversation(guard.user.id);
    return ok({ conversationId: conv.id }, 201);
  } catch (e) {
    return errorResponse(e);
  }
}
