// Editor task service (roadmap V8 — Visual Editor redesign).
//
// CRUD over Site.editorTasksJson + the BATCH RUNNER. Nothing here plans or
// applies on task creation — collection is free; execution happens only on
// the owner's explicit "run" command, ONE task per request so the UI can show
// per-task progress and long AI calls never exceed proxy timeouts. Each run
// reuses the existing revision machinery end to end:
//
//   createRevisionPlan(editorContext)  → ChangePlan (PENDING)
//   applyChangePlan(deferBuild)        → CHAT_APPLY ledger version
//
// and when the LAST task of a batch settles on a bundle engine, a single
// REVISION rebuild materializes all of them into the served artifact.

import { db } from "@/lib/db";
import type { Site } from "@/generated/prisma/client";
import { createRevisionPlan, applyChangePlan } from "@/modules/builder/site-service";
import { enqueueBuild } from "@/modules/builder/runner";
import { sanitizeSpec, type SiteSpec } from "@/modules/ai-gateway/spec";
import { sanitizeBlueprint } from "@/modules/ai-gateway/blueprint";
import { sanitizeBundle } from "@/modules/bundle/contract";
import { interpolate } from "@/i18n/interpolate";
import { en as dictEn } from "@/i18n/en";
import { fa as dictFa } from "@/i18n/fa";
import {
  buildPageRefs,
  resolveTaskRef,
  type RevisionEditorContext,
  type EditorRefSummary,
} from "./refs";
import {
  parseEditorTasks,
  sanitizeTaskRef,
  newTaskId,
  MAX_EDITOR_TASKS,
  type EditorTask,
  type EditorTaskResult,
} from "./tasks";

export class EditorTaskError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

type Actor = { id: string; role: string };

/** Load + sanitize the queue straight from the site row. */
export async function listEditorTasks(siteId: string): Promise<EditorTask[]> {
  const site = await db.site.findUnique({ where: { id: siteId }, select: { editorTasksJson: true } });
  return parseEditorTasks(site?.editorTasksJson);
}

async function persistTasks(siteId: string, tasks: EditorTask[]): Promise<void> {
  await db.site.update({
    where: { id: siteId },
    // updatedAt is @updatedAt — the queue itself is not a spec version (the
    // ledger tracks content; the queue is editor session state).
    data: { editorTasksJson: tasks as unknown as import("@/generated/prisma/client").Prisma.InputJsonValue },
  });
}

async function loadWritableSite(siteId: string, user: Actor, min: "EDITOR" | "MANAGER" = "EDITOR"): Promise<Site> {
  const { requireSiteMember } = await import("@/modules/identity/site-access");
  const site = (await requireSiteMember<Site>(siteId, user, min))?.site ?? null;
  if (!site) throw new EditorTaskError("SITE_NOT_FOUND", "Site not found.");
  if (site.status !== "READY") throw new EditorTaskError("SITE_NOT_READY", "Site is not ready for editing.");
  return site;
}

/** Append a queued task (chat capture / marker note / manual entry). */
export async function addEditorTask(
  siteId: string,
  user: Actor,
  input: { instruction: string; note?: string; ref?: unknown }
): Promise<EditorTask> {
  await loadWritableSite(siteId, user);
  const tasks = await listEditorTasks(siteId);
  if (tasks.length >= MAX_EDITOR_TASKS) {
    throw new EditorTaskError("QUEUE_FULL", `The task queue holds at most ${MAX_EDITOR_TASKS} tasks.`);
  }
  const instruction = input.instruction.trim().slice(0, 600);
  if (instruction.length < 2) throw new EditorTaskError("INVALID_INSTRUCTION", "instruction is required.");
  const now = new Date().toISOString();
  const task: EditorTask = {
    id: newTaskId(),
    instruction,
    status: "QUEUED",
    createdAt: now,
    updatedAt: now,
  };
  const note = typeof input.note === "string" ? input.note.trim().slice(0, 300) : "";
  if (note) task.note = note;
  const ref = sanitizeTaskRef(input.ref);
  if (ref) task.ref = ref;
  await persistTasks(siteId, [...tasks, task]);
  return task;
}

/** Edit instruction/note of a still-queued task (review step of the flow). */
export async function updateEditorTask(
  siteId: string,
  user: Actor,
  taskId: string,
  patch: { instruction?: string; note?: string | null; status?: string }
): Promise<EditorTask> {
  await loadWritableSite(siteId, user);
  const tasks = await listEditorTasks(siteId);
  const idx = tasks.findIndex((t) => t.id === taskId);
  if (idx < 0) throw new EditorTaskError("TASK_NOT_FOUND", "Task not found.");
  const task = tasks[idx];
  if (task.status === "RUNNING") throw new EditorTaskError("TASK_RUNNING", "Task is currently executing.");
  if (typeof patch.instruction === "string") {
    const instruction = patch.instruction.trim().slice(0, 600);
    if (instruction.length < 2) throw new EditorTaskError("INVALID_INSTRUCTION", "instruction is required.");
    task.instruction = instruction;
  }
  if (patch.note !== undefined) {
    const note = typeof patch.note === "string" ? patch.note.trim().slice(0, 300) : "";
    if (note) task.note = note;
    else delete task.note;
  }
  if (patch.status === "QUEUED" && (task.status === "FAILED" || task.status === "CANCELLED")) {
    // Re-queue a failed/cancelled task for another attempt.
    task.status = "QUEUED";
    delete task.result;
  }
  if (patch.status === "CANCELLED" && task.status === "QUEUED") {
    task.status = "CANCELLED";
  }
  task.updatedAt = new Date().toISOString();
  tasks[idx] = task;
  await persistTasks(siteId, tasks);
  return task;
}

export async function deleteEditorTask(siteId: string, user: Actor, taskId: string): Promise<void> {
  await loadWritableSite(siteId, user);
  const tasks = await listEditorTasks(siteId);
  const next = tasks.filter((t) => t.id !== taskId);
  if (next.length === tasks.length) throw new EditorTaskError("TASK_NOT_FOUND", "Task not found.");
  await persistTasks(siteId, next);
}

/** Reorder the queue (review step: move tasks up/down or full reorder). */
export async function reorderEditorTasks(siteId: string, user: Actor, orderedIds: string[]): Promise<EditorTask[]> {
  await loadWritableSite(siteId, user);
  const tasks = await listEditorTasks(siteId);
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const next: EditorTask[] = [];
  for (const id of orderedIds) {
    const t = byId.get(id);
    if (t) {
      next.push(t);
      byId.delete(id);
    }
  }
  // Anything not mentioned keeps its relative order at the end.
  next.push(...tasks.filter((t) => byId.has(t.id)));
  await persistTasks(siteId, next);
  return next;
}

/** Clear finished tasks (DONE/FAILED/CANCELLED) from the queue. */
export async function clearFinishedTasks(siteId: string, user: Actor): Promise<EditorTask[]> {
  await loadWritableSite(siteId, user);
  const tasks = await listEditorTasks(siteId);
  const next = tasks.filter((t) => t.status === "QUEUED" || t.status === "RUNNING");
  await persistTasks(siteId, next);
  return next;
}

function refSummaries(refs: ReturnType<typeof buildPageRefs>): EditorRefSummary[] {
  return refs.map((r) => ({
    num: r.num,
    kind: r.kind,
    ...(r.sectionId ? { sectionId: r.sectionId } : {}),
    ...(r.widgetId ? { widgetId: r.widgetId } : {}),
    ...(r.shellArea ? { shellArea: r.shellArea } : {}),
    label: r.label,
  }));
}

/** Dictionary-driven ack copy (modules import the dictionaries directly —
 *  the UI copy guard only governs src/components + src/app). */
function taskQueuedAck(locale: string, num: number): string {
  const dict = locale === "fa" ? dictFa : dictEn;
  const key = "ve.taskQueued" as keyof typeof dictEn;
  const template = (dict[key] as string) ?? (dictEn[key] as string) ?? "Task #{n} added to the queue.";
  return interpolate(template, { n: num });
}

/**
 * Run the FIRST queued task. One task per request: the UI loops until
 * `remaining === 0`, showing live per-task progress. When the batch settles
 * on a bundle engine, ONE REVISION rebuild materializes everything.
 */
export async function runNextEditorTask(
  siteId: string,
  user: Actor,
  uiLocale: string
): Promise<{ ran: EditorTask | null; remaining: number; buildQueued: boolean }> {
  const site = await loadWritableSite(siteId, user, "MANAGER");
  const tasks = await listEditorTasks(siteId);
  const task = tasks.find((t) => t.status === "QUEUED");
  const remainingQueued = () => tasks.filter((t) => t.status === "QUEUED").length;

  if (!task) {
    // Batch settled (or empty queue): materialize bundle engines once.
    const buildQueued = await maybeMaterialize(siteId);
    return { ran: null, remaining: 0, buildQueued };
  }

  const spec: SiteSpec | null = sanitizeSpec(site.specJson);
  if (!spec) throw new EditorTaskError("SITE_HAS_NO_SPEC", "Site has no valid spec.");
  const bp = sanitizeBlueprint(site.blueprintJson);

  const pending = await db.changePlan.findFirst({ where: { siteId, status: "PENDING" } });
  if (pending) throw new EditorTaskError("PENDING_PLAN_EXISTS", "Apply or discard the pending change plan first.");

  task.status = "RUNNING";
  task.updatedAt = new Date().toISOString();
  const idx = tasks.findIndex((t) => t.id === task.id);
  await persistTasks(siteId, tasks);

  const result: EditorTaskResult = {};
  try {
    // Editor context: numbered refs of the task's page, the task's target
    // marked as SELECTED. Ids are re-resolved against the CURRENT spec —
    // a stale sectionId degrades per refs.resolveTaskRef (never guesses).
    const claimedPagePath = task.ref?.pagePath;
    const pagePath = claimedPagePath && spec.pages.some((p) => p.slug === claimedPagePath)
      ? claimedPagePath
      : (spec.pages[0]?.slug ?? "home");
    const refs = buildPageRefs(spec, (bp?.widgets ?? []).map((w) => ({ id: w.id, widget: w.widget, pagePath: w.pagePath })), pagePath, spec.locale === "fa" ? "fa" : "en");
    const taskRefNum = task.ref?.num;
    const selectionNums = typeof taskRefNum === "number" ? [taskRefNum] : [];
    const editorContext: RevisionEditorContext = {
      pagePath,
      refs: refSummaries(refs),
      selectionNums,
    };

    const message = composeTaskMessage(task);
    const plan = await createRevisionPlan(siteId, user, message, editorContext);
    result.summary = plan.summary;

    let applied = 0;
    let failed: { type: string; reason: string }[] = [];
    try {
      const report = await applyChangePlan(plan.id, user, { deferBuild: true });
      applied = report.applied;
      failed = report.failed;
    } catch (e) {
      result.error = e instanceof Error ? e.message.slice(0, 300) : "apply failed";
    }

    const latest = await db.siteVersion.findFirst({
      where: { siteId },
      orderBy: { versionNo: "desc" },
      select: { versionNo: true },
    });
    result.applied = applied;
    if (failed.length > 0) result.failed = failed.slice(0, 10);
    result.versionNo = latest?.versionNo;
    task.status = applied > 0 ? "DONE" : "FAILED";
    if (applied === 0 && !result.error) result.error = "planner produced no applicable ops";
    // Ack message lands in the persisted chat thread (history preserved).
    await db.message.create({ data: { siteId, role: "assistant", content: taskResultAck(uiLocale, task, numOf(tasks, task)) } });
  } catch (e) {
    task.status = "FAILED";
    result.error = e instanceof Error ? e.message.slice(0, 300) : "task failed";
  }

  task.result = result;
  task.updatedAt = new Date().toISOString();
  tasks[idx] = task;
  await persistTasks(siteId, tasks);

  const remaining = remainingQueued();
  const buildQueued = remaining === 0 ? await maybeMaterialize(siteId) : false;
  return { ran: task, remaining, buildQueued };
}

function numOf(tasks: EditorTask[], task: EditorTask): number {
  return tasks.findIndex((t) => t.id === task.id) + 1;
}

function taskResultAck(locale: string, task: EditorTask, num: number): string {
  const dict = locale === "fa" ? dictFa : dictEn;
  const key = task.status === "DONE" ? ("ve.taskDone" as keyof typeof dictEn) : ("ve.taskFailed" as keyof typeof dictEn);
  const template = (dict[key] as string) ?? (dictEn[key] as string) ?? "Task #{n}: {status}";
  return interpolate(template, { n: num, applied: task.result?.applied ?? 0, error: task.result?.error ?? "" });
}

/** The planner sees the user instruction + the marker note + a compact
 *  structured hint of the resolved target (the refs block in the prompt
 *  carries the full numbered list). */
function composeTaskMessage(task: EditorTask): string {
  const parts: string[] = [task.instruction];
  if (task.ref) {
    const bits: string[] = [];
    if (task.ref.num) bits.push(`#${task.ref.num}`);
    if (task.ref.label) bits.push(task.ref.label);
    if (task.ref.propPath) bits.push(`field ${task.ref.propPath}`);
    if (bits.length > 0) parts.push(`[target: ${bits.join(" · ")}]`);
  }
  if (task.note) parts.push(`[note: ${task.note}]`);
  return parts.join(" ").slice(0, 900);
}

/** Bundle engines serve BUILT html — after a batch lands, one REVISION
 *  rebuild materializes all applied tasks into the served artifact. */
async function maybeMaterialize(siteId: string): Promise<boolean> {
  try {
    const site = await db.site.findUnique({
      where: { id: siteId },
      select: { ownerId: true, blueprintJson: true, bundleJson: true },
    });
    if (!site) return false;
    const engine = sanitizeBlueprint(site.blueprintJson)?.engine;
    const hasBundle = sanitizeBundle(site.bundleJson) !== null;
    if (engine !== "static" && !(engine === "react" && hasBundle)) return false;
    await enqueueBuild(siteId, site.ownerId, "REVISION");
    return true;
  } catch {
    // Build already in progress / transient: the user can rebuild manually.
    return false;
  }
}
