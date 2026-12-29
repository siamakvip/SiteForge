// Editor task queue (roadmap V8 — Visual Editor redesign).
//
// User requests collected from the preview editor (chat + selection markers)
// land here FIRST and are NOT executed until the owner approves the batch.
// The queue lives on Site.editorTasksJson — a site-scoped ordered JSON list
// (single-owner editing; order = array index). This module is the PURE
// contract + sanitizer; the service wraps it with db access and the runner.
//
// Invariants enforced here:
//   - at most 30 tasks per site (bounded payload),
//   - instructions ≤ 600 chars, notes ≤ 300,
//   - refs pass sanitizeTaskRef (never trust client ids beyond shape),
//   - statuses are from the fixed set; results only from the runner.

export type EditorTaskStatus = "QUEUED" | "RUNNING" | "DONE" | "FAILED" | "CANCELLED";
export const EDITOR_TASK_STATUSES: EditorTaskStatus[] = ["QUEUED", "RUNNING", "DONE", "FAILED", "CANCELLED"];

export const MAX_EDITOR_TASKS = 30;

export type EditorTaskResult = {
  summary?: string;
  applied?: number;
  failed?: { type: string; reason: string }[];
  error?: string;
  versionNo?: number;
};

export type EditorTask = {
  id: string;
  instruction: string;
  note?: string;
  ref?: import("./refs").TaskRef;
  status: EditorTaskStatus;
  result?: EditorTaskResult;
  createdAt: string;
  updatedAt: string;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const ID_RE = /^[A-Za-z0-9_-]{6,40}$/;
const PROP_PATH_RE = /^props\.(?!__proto__\b|constructor\b|prototype\b)[A-Za-z0-9_]+(\[\d{1,2}\])?(\.[A-Za-z0-9_]+)?$/;

function cleanText(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** Shape-check a client-supplied selection ref. Structure only — the runner
 *  re-resolves ids against the CURRENT spec before planning (refs.ts). */
export function sanitizeTaskRef(raw: unknown): EditorTask["ref"] | undefined {
  if (!isRecord(raw)) return undefined;
  const kind = raw.kind;
  if (kind !== "section" && kind !== "nav" && kind !== "footer" && kind !== "widget" && kind !== "region") return undefined;
  const pagePath = cleanText(raw.pagePath, 60);
  if (!pagePath) return undefined;
  const ref: NonNullable<EditorTask["ref"]> = { kind, pagePath };
  if (typeof raw.num === "number" && Number.isInteger(raw.num) && raw.num >= 1 && raw.num <= 99) ref.num = raw.num;
  const sid = cleanText(raw.sectionId, 60);
  if (sid && /^[A-Za-z0-9_-]{1,60}$/.test(sid)) ref.sectionId = sid;
  const stype = cleanText(raw.sectionType, 30);
  if (stype) ref.sectionType = stype;
  const wid = cleanText(raw.widgetId, 40);
  if (wid && /^[A-Za-z0-9_-]{1,40}$/.test(wid)) ref.widgetId = wid;
  const widget = cleanText(raw.widget, 30);
  if (widget) ref.widget = widget;
  if (raw.shellArea === "nav" || raw.shellArea === "footer") ref.shellArea = raw.shellArea;
  const propPath = cleanText(raw.propPath, 60);
  if (propPath && PROP_PATH_RE.test(propPath)) ref.propPath = propPath;
  const label = cleanText(raw.label, 120);
  if (label) ref.label = label;
  if (isRecord(raw.descriptor)) {
    const tag = cleanText(raw.descriptor.tag, 30);
    const snippet = cleanText(raw.descriptor.textSnippet, 200);
    if (tag || snippet) ref.descriptor = { tag: tag || "div", textSnippet: snippet };
  }
  return ref;
}

function sanitizeTask(raw: unknown, index: number): EditorTask | null {
  if (!isRecord(raw)) return null;
  const instruction = cleanText(raw.instruction, 600);
  if (instruction.length < 2) return null;
  const id = typeof raw.id === "string" && ID_RE.test(raw.id) ? raw.id : `task-${Date.now().toString(36)}${index.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const status = EDITOR_TASK_STATUSES.includes(raw.status as EditorTaskStatus) ? (raw.status as EditorTaskStatus) : "QUEUED";
  const now = new Date().toISOString();
  const task: EditorTask = {
    id,
    instruction,
    status,
    createdAt: typeof raw.createdAt === "string" && raw.createdAt.length >= 10 ? raw.createdAt.slice(0, 30) : now,
    updatedAt: typeof raw.updatedAt === "string" && raw.updatedAt.length >= 10 ? raw.updatedAt.slice(0, 30) : now,
  };
  const note = cleanText(raw.note, 300);
  if (note) task.note = note;
  const ref = sanitizeTaskRef(raw.ref);
  if (ref) task.ref = ref;
  if (isRecord(raw.result)) {
    const result: EditorTaskResult = {};
    const summary = cleanText(raw.result.summary, 600);
    if (summary) result.summary = summary;
    if (typeof raw.result.applied === "number" && raw.result.applied >= 0) result.applied = Math.floor(raw.result.applied);
    if (Array.isArray(raw.result.failed)) {
      result.failed = raw.result.failed.slice(0, 20).filter(isRecord).map((f) => ({
        type: cleanText(f.type, 40) || "unknown",
        reason: cleanText(f.reason, 200),
      }));
    }
    const error = cleanText(raw.result.error, 300);
    if (error) result.error = error;
    if (typeof raw.result.versionNo === "number" && raw.result.versionNo >= 0) result.versionNo = Math.floor(raw.result.versionNo);
    if (Object.keys(result).length > 0) task.result = result;
  }
  return task;
}

/** Full-list sanitizer at the storage boundary (read-modify-write paths). */
export function sanitizeEditorTasks(raw: unknown): EditorTask[] {
  if (!Array.isArray(raw)) return [];
  const out: EditorTask[] = [];
  const seen = new Set<string>();
  for (const item of raw.slice(0, MAX_EDITOR_TASKS)) {
    const task = sanitizeTask(item, out.length);
    if (!task || seen.has(task.id)) continue;
    seen.add(task.id);
    out.push(task);
  }
  return out;
}

/** Parse the raw Site.editorTasksJson column. */
export function parseEditorTasks(raw: unknown): EditorTask[] {
  return sanitizeEditorTasks(raw);
}

export function newTaskId(): string {
  return `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
