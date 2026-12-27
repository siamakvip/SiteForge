// Editor state (roadmap V8): GET /api/sites/[id]/editor-state → the exact
// payload the /editor route renders with. The client refetches it after
// server-side changes (task apply, shell save, version restore) so canvas,
// queue, chat and version display stay in sync — one source of truth.

import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import { apiSiteMember } from "@/modules/identity/site-access";
import { loadEditorState } from "@/modules/editor/state";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  try {
    const member = await apiSiteMember(id, guard.user, "EDITOR");
    if (!member) {
      return bad("Site not found.", 404);
    }
    const state = await loadEditorState(id);
    if (!state) return bad("Site not found.", 404);
    return ok({ state });
  } catch (e) {
    return errorResponse(e);
  }
}
