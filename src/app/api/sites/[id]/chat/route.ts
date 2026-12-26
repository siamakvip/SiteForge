import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import { createRevisionPlan } from "@/modules/builder/site-service";
import { addEditorTask, listEditorTasks } from "@/modules/editor/service";
import { db } from "@/lib/db";
import type { RevisionEditorContext } from "@/modules/editor/refs";
import { interpolate } from "@/i18n/interpolate";
import { en as dictEn } from "@/i18n/en";
import { fa as dictFa } from "@/i18n/fa";

type EditorBody = {
  /** "task" = capture to the queue (no AI call); "plan" = classic immediate plan. */
  mode?: "task" | "plan";
  locale?: string;
  /** Task-bound selection ref (sanitized; the runner re-resolves ids). */
  ref?: unknown;
  /** plan-mode targeting context from the Visual Editor (numbered refs). */
  context?: RevisionEditorContext;
};

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const body = (await req.json().catch(() => null)) as { message?: string; editor?: EditorBody } | null;
    const message = body?.message?.trim();
    if (!message || message.length < 2) return bad("message is required.");

    const editor = body?.editor;

    // ---- Visual Editor capture mode (roadmap V8): the request lands in the
    // task queue as-is. NO planner call — execution is a separate, explicit
    // batch approval (review → edit → reorder → run).
    if (editor?.mode === "task") {
      const site = await db.site.findUnique({ where: { id }, select: { id: true, ownerId: true } });
      if (!site || (site.ownerId !== guard.user.id && guard.user.role !== "ADMIN")) {
        return bad("Site not found.", 404);
      }
      await db.message.create({ data: { siteId: id, role: "user", content: message.slice(0, 1000) } });
      const task = await addEditorTask(id, guard.user, {
        instruction: message,
        ref: editor.ref,
      });
      const locale = editor.locale === "fa" ? "fa" : "en";
      const tasks = await listEditorTasks(id);
      const num = Math.max(1, tasks.findIndex((t) => t.id === task.id) + 1);
      const key = "ve.taskQueued" as keyof typeof dictEn;
      const template = ((locale === "fa" ? dictFa[key] : dictEn[key]) as string) ?? "Task #{n} added to the queue.";
      await db.message.create({ data: { siteId: id, role: "assistant", content: interpolate(template, { n: num }) } });
      const messages = await db.message.findMany({
        where: { siteId: id },
        orderBy: { createdAt: "asc" },
        select: { id: true, role: true, content: true, createdAt: true },
      });
      return ok({ task, tasks, messages });
    }

    // ---- classic revision-plan mode (preview chat) — now editor-context
    // aware when the caller supplies refs (element targeting beats keywords).
    const plan = await createRevisionPlan(id, guard.user, message.slice(0, 1000), editor?.context);

    const messages = await db.message.findMany({
      where: { siteId: id },
      orderBy: { createdAt: "asc" },
      select: { id: true, role: true, content: true, createdAt: true },
    });

    return ok({
      plan: { id: plan.id, summary: plan.summary, status: plan.status, ops: safeOps(plan.diffJson) },
      messages,
    });
  } catch (e) {
    return errorResponse(e);
  }
}

function safeOps(diffJson: unknown): { type: string; params: Record<string, unknown> }[] {
  // diffJson is jsonb ({ summary, ops }); legacy string rows are tolerated.
  let ops: unknown = diffJson;
  if (typeof diffJson === "string") {
    try {
      ops = JSON.parse(diffJson);
    } catch {
      return [];
    }
  }
  const list = (ops as { ops?: unknown } | null)?.ops;
  if (!Array.isArray(list)) return [];
  return list.filter(
    (o): o is { type: string; params: Record<string, unknown> } =>
      !!o && typeof o === "object" && typeof (o as { type?: unknown }).type === "string"
  );
}
