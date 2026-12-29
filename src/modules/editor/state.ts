// Editor state loader (roadmap V8) — ONE payload builder shared by the
// /editor route (server component) and the /api/sites/[id]/editor-state
// endpoint, so after every server-side change (task apply, shell save,
// version restore) the client refetches the exact same shape.

import { db } from "@/lib/db";
import { getT } from "@/i18n";
import { parseSpec } from "@/modules/builder/site-service";
import { sanitizeSpec, type SiteSpec } from "@/modules/ai-gateway/spec";
import { effectiveBlueprint, resolveShell, type BlueprintShell } from "@/modules/ai-gateway/blueprint";
import { sanitizeBundle } from "@/modules/bundle/contract";
import { listSiteSections, type SectionsPayload } from "@/modules/sections/service";
import { listEditorTasks } from "./service";
import type { EditorTask } from "./tasks";

export type EditorState = {
  siteId: string;
  ownerId: string;
  siteSlug: string;
  siteName: string;
  locale: string;
  status: string;
  spec: SiteSpec;
  pages: SectionsPayload["pages"];
  catalog: SectionsPayload["catalog"];
  /** Effective shared shell (blueprint) — null when the site has none. */
  shell: BlueprintShell | null;
  shellPages: { path: string; title: string }[];
  engine: "static" | "react";
  hasBundle: boolean;
  widgets: { id: string; widget: string; pagePath: string }[];
  tasks: EditorTask[];
  messages: { id: string; role: "user" | "assistant"; content: string; createdAt: Date }[];
  pendingPlan: { id: string; summary: string; ops: { type: string; params: Record<string, unknown> }[] } | null;
  versionNo: number | null;
  accent: string;
};

function safeOps(diffJson: unknown): { type: string; params: Record<string, unknown> }[] {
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

/** Ownership must be verified by the CALLER (route/page access rules differ). */
export async function loadEditorState(siteId: string): Promise<EditorState | null> {
  const site = await db.site.findUnique({ where: { id: siteId } });
  if (!site || site.status === "DELETED") return null;
  const spec = await parseSpec(site);
  if (!spec) return null;
  // Same resolution as every other service: stored blueprint when valid,
  // spec-derived fallback for pre-ENGINE-PIVOT sites (never crash on a
  // missing blueprintJson — the dashboard editor keeps working).
  const bp = effectiveBlueprint(site);
  const bundle = sanitizeBundle(site.bundleJson);
  const { t, locale } = await getT();

  const payload = await listSiteSections(site.id);
  const tasks = await listEditorTasks(site.id);
  const messages = await db.message.findMany({
    where: { siteId: site.id },
    orderBy: { createdAt: "asc" },
    select: { id: true, role: true, content: true, createdAt: true },
  });
  const pending = await db.changePlan.findFirst({ where: { siteId: site.id, status: "PENDING" } });
  const latest = await db.siteVersion.findFirst({
    where: { siteId: site.id },
    orderBy: { versionNo: "desc" },
    select: { versionNo: true },
  });
  const specForShell = sanitizeSpec(site.specJson);

  return {
    siteId: site.id,
    ownerId: site.ownerId,
    siteSlug: site.slug,
    siteName: site.name,
    locale,
    status: site.status,
    spec,
    pages: payload.pages,
    catalog: payload.catalog,
    shell: bp ? resolveShell(bp, specForShell) : null,
    shellPages: (bp?.pages
      ? bp.pages.map((p) => ({ path: p.path, title: p.title }))
      : spec.pages.map((p) => ({ path: p.slug, title: p.title }))),
    engine: bp?.engine ?? "static",
    hasBundle: bundle !== null,
    widgets: (bp?.widgets ?? []).map((w) => ({ id: w.id, widget: w.widget, pagePath: w.pagePath })),
    tasks,
    messages: messages.map((m) => ({ ...m, role: m.role === "user" ? ("user" as const) : ("assistant" as const) })),
    pendingPlan: pending ? { id: pending.id, summary: pending.summary, ops: safeOps(pending.diffJson) } : null,
    versionNo: latest?.versionNo ?? null,
    accent: bp?.tokens.palette.primary ?? spec.brand.colors.primary,
  };
}

/** The editor serves READY sites; other statuses get the preview's UX. */
export function editorRouteFor(state: Pick<EditorState, "ownerId" | "siteSlug" | "status">): string | null {
  if (state.status !== "READY") return `/preview/${state.ownerId}/${state.siteSlug}`;
  return null;
}
