// Batch run (roadmap V8): executes the FIRST queued task — the client loops
// this endpoint until { remaining: 0 }, so every AI call stays inside one
// short request and the UI shows live per-task progress. When the batch
// settles on a bundle engine, the endpoint queues ONE REVISION rebuild.
//
// POST /api/sites/[id]/editor-tasks/run   body: { locale?: "fa" | "en" }

import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";
import { EditorTaskError, listEditorTasks, runNextEditorTask } from "@/modules/editor/service";

function statusFor(code: string): number {
  if (code === "SITE_NOT_FOUND") return 404;
  if (code === "PENDING_PLAN_EXISTS" || code === "PENDING_PLAN_LOCK" || code === "SITE_NOT_READY" || code === "BUILD_IN_PROGRESS") return 409;
  return 400;
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  try {
    const site = await db.site.findUnique({ where: { id } });
    if (!site || (site.ownerId !== guard.user.id && guard.user.role !== "ADMIN")) {
      return bad("Site not found.", 404);
    }
    const body = (await req.json().catch(() => ({}))) as { locale?: string } | null;
    const locale = body?.locale === "fa" ? "fa" : "en";
    const result = await runNextEditorTask(id, guard.user, locale);
    return ok({ ...result, tasks: await listEditorTasks(id) });
  } catch (e) {
    if (e instanceof EditorTaskError) return bad(e.message, statusFor(e.code), e.code);
    return errorResponse(e);
  }
}
