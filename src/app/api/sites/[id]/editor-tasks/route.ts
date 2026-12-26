// Visual Editor task queue (roadmap V8):
// GET   /api/sites/[id]/editor-tasks         → the ordered queue
// POST  /api/sites/[id]/editor-tasks         → enqueue one request
//       body: { instruction, note?, ref? } — NOTHING executes here; the task
//       waits for the owner's explicit batch run.
// PATCH /api/sites/[id]/editor-tasks         → reorder: { order: [taskId...] }

import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";
import {
  EditorTaskError,
  addEditorTask,
  listEditorTasks,
  reorderEditorTasks,
} from "@/modules/editor/service";

function statusFor(code: string): number {
  if (code === "SITE_NOT_FOUND" || code === "TASK_NOT_FOUND") return 404;
  if (code === "PENDING_PLAN_EXISTS" || code === "PENDING_PLAN_LOCK" || code === "SITE_NOT_READY" || code === "TASK_RUNNING") return 409;
  if (code === "QUEUE_FULL") return 409;
  return 400;
}

function taskErrorResponse(e: unknown) {
  if (e instanceof EditorTaskError) return bad(e.message, statusFor(e.code), e.code);
  return errorResponse(e);
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  try {
    const site = await db.site.findUnique({ where: { id } });
    if (!site || (site.ownerId !== guard.user.id && guard.user.role !== "ADMIN")) {
      return bad("Site not found.", 404);
    }
    return ok({ tasks: await listEditorTasks(id) });
  } catch (e) {
    return taskErrorResponse(e);
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  try {
    const body = (await req.json().catch(() => null)) as { instruction?: string; note?: string; ref?: unknown } | null;
    const instruction = body?.instruction?.trim() ?? "";
    if (instruction.length < 2) return bad("instruction is required.");
    const task = await addEditorTask(id, guard.user, {
      instruction,
      note: body?.note,
      ref: body?.ref,
    });
    return ok({ task, tasks: await listEditorTasks(id) }, 201);
  } catch (e) {
    return taskErrorResponse(e);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  try {
    const body = (await req.json().catch(() => null)) as { order?: string[] } | null;
    if (!Array.isArray(body?.order) || body.order.length === 0) {
      return bad("order (taskId array) is required.");
    }
    const tasks = await reorderEditorTasks(id, guard.user, body.order.slice(0, 40));
    return ok({ tasks });
  } catch (e) {
    return taskErrorResponse(e);
  }
}
