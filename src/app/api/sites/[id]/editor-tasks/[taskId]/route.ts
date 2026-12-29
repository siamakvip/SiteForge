// One task of the Visual Editor queue (roadmap V8):
// PATCH  /api/sites/[id]/editor-tasks/[taskId] → edit instruction/note,
//        re-queue a failed task ({status:"QUEUED"}) or cancel a queued one
// DELETE /api/sites/[id]/editor-tasks/[taskId] → remove it

import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import {
  EditorTaskError,
  deleteEditorTask,
  listEditorTasks,
  updateEditorTask,
} from "@/modules/editor/service";

function statusFor(code: string): number {
  if (code === "SITE_NOT_FOUND" || code === "TASK_NOT_FOUND") return 404;
  if (code === "PENDING_PLAN_EXISTS" || code === "TASK_RUNNING" || code === "SITE_NOT_READY") return 409;
  return 400;
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; taskId: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id, taskId } = await params;
  try {
    const body = (await req.json().catch(() => null)) as { instruction?: string; note?: string | null; status?: string } | null;
    const task = await updateEditorTask(id, guard.user, taskId, {
      instruction: body?.instruction,
      note: body?.note,
      status: body?.status,
    });
    return ok({ task, tasks: await listEditorTasks(id) });
  } catch (e) {
    if (e instanceof EditorTaskError) return bad(e.message, statusFor(e.code), e.code);
    return errorResponse(e);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; taskId: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id, taskId } = await params;
  try {
    await deleteEditorTask(id, guard.user, taskId);
    return ok({ tasks: await listEditorTasks(id) });
  } catch (e) {
    if (e instanceof EditorTaskError) return bad(e.message, statusFor(e.code), e.code);
    return errorResponse(e);
  }
}
