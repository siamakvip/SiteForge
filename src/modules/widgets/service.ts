// Widget instance management (roadmap V4 — Schema Dashboard).
//
// ZERO-TOKEN contract: every operation here is a pure data edit on the site's
// blueprint — no AI call, no rebuild. The serve-time injection resolves slots
// through Site.blueprintJson on every request, so a change is LIVE as soon as
// commitSpec returns (and it lands in the append-only ledger as a MANUAL
// version, protected by rollback like every other write path).
//
// Props are normalized through the declarative widget schemas
// (widgets/schema.ts) — the schema layer is the storage-boundary trust check;
// the per-widget validate() inside each embed remains the render-time one.

import { db } from "@/lib/db";
import { commitSpec } from "@/modules/builder/versioning";
import { sanitizeSpec } from "@/modules/ai-gateway/spec";
import {
  effectiveBlueprint,
  type BlueprintWidgetName,
  type BlueprintWidgetRef,
  type SiteBlueprint,
} from "@/modules/ai-gateway/blueprint";
import { WIDGET_REGISTRY } from "@/widgets/registry";
import { validatePropsBySchema, WIDGET_SCHEMAS } from "@/widgets/schema";

export class WidgetInstanceError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

/** Catalog entry for the dashboard: definition + schema in one shape. */
export type WidgetCatalogEntry = {
  name: BlueprintWidgetName;
  label: Record<"en" | "fa", string>;
  planHint: Record<"en" | "fa", string>;
  fields: WidgetFieldSchemaList;
};

type WidgetFieldSchemaList = (typeof WIDGET_SCHEMAS)[BlueprintWidgetName]["fields"];

const CATALOG: WidgetCatalogEntry[] = (
  Object.keys(WIDGET_REGISTRY) as BlueprintWidgetName[]
).map((name) => ({
  name,
  label: WIDGET_REGISTRY[name].label as Record<"en" | "fa", string>,
  planHint: WIDGET_REGISTRY[name].planHint as Record<"en" | "fa", string>,
  fields: WIDGET_SCHEMAS[name].fields,
}));

type EditableSite = { siteId: string; spec: NonNullable<ReturnType<typeof sanitizeSpec>>; bp: SiteBlueprint };

async function loadEditableSite(siteId: string): Promise<EditableSite> {
  const site = await db.site.findUnique({ where: { id: siteId } });
  if (!site || site.status === "DELETED") {
    throw new WidgetInstanceError("SITE_NOT_FOUND", "Site not found.");
  }
  const spec = sanitizeSpec(site.specJson);
  if (!spec) throw new WidgetInstanceError("SITE_HAS_NO_SPEC", "Site has no valid spec.");
  // Pre-ENGINE-PIVOT sites: derive the blueprint from the spec (write paths
  // then commit it, migrating the site on first widget edit).
  const bp = effectiveBlueprint(site);
  if (!bp) throw new WidgetInstanceError("SITE_HAS_NO_BLUEPRINT", "Site has no valid blueprint.");
  return { siteId: site.id, spec, bp };
}

/** A PENDING ChangePlan freezes widget edits (same lock as content saves). */
async function assertNoPendingPlan(siteId: string): Promise<void> {
  const pending = await db.changePlan.count({ where: { siteId, status: "PENDING" } }).catch(() => 0);
  if (pending > 0) {
    throw new WidgetInstanceError("PENDING_PLAN_LOCK", "Apply or discard the pending change plan first.");
  }
}

function requireName(raw: unknown): BlueprintWidgetName {
  const name = typeof raw === "string" ? raw : "";
  if (!(name in WIDGET_REGISTRY)) {
    throw new WidgetInstanceError("UNKNOWN_WIDGET", `Unknown widget "${name}".`);
  }
  return name as BlueprintWidgetName;
}

function requirePagePath(bp: SiteBlueprint, raw: unknown): string {
  const pagePath = typeof raw === "string" ? raw : "";
  if (!bp.pages.some((p) => p.path === pagePath)) {
    throw new WidgetInstanceError("UNKNOWN_PAGE", `Page "${pagePath}" does not exist on this site.`);
  }
  return pagePath;
}

function uniqueInstanceId(bp: SiteBlueprint, name: BlueprintWidgetName): string {
  const taken = new Set(bp.widgets.map((w) => w.id));
  const base = `w-${name.replace(/[^a-z0-9]+/gi, "-")}`;
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) {
    const id = `${base}-${n}`;
    if (!taken.has(id)) return id;
  }
}

async function commitWidgets(siteId: string, spec: EditableSite["spec"], bp: SiteBlueprint, label: string) {
  const { versionNo } = await commitSpec(siteId, spec, "MANUAL", { blueprint: bp, label });
  return { versionNo };
}

function normalizeProps(name: BlueprintWidgetName, raw: unknown): Record<string, unknown> {
  return validatePropsBySchema(WIDGET_SCHEMAS[name], raw);
}

export type WidgetInstancesPayload = {
  pages: { path: string; title: string }[];
  instances: BlueprintWidgetRef[];
  catalog: WidgetCatalogEntry[];
};

/** GET /api/sites/[id]/widgets — pages + current instances + widget catalog.
 *  Falls back to the spec-derived blueprint for pre-ENGINE-PIVOT sites. */
export async function listSiteWidgets(siteId: string): Promise<WidgetInstancesPayload> {
  const site = await db.site.findUnique({ where: { id: siteId }, select: { blueprintJson: true, specJson: true } });
  const bp = effectiveBlueprint(site ?? { blueprintJson: null, specJson: null });
  return {
    pages: bp ? bp.pages.map((p) => ({ path: p.path, title: p.title })) : [],
    instances: bp ? bp.widgets : [],
    catalog: CATALOG,
  };
}

/** POST /api/sites/[id]/widgets — add one instance. Body: { widget, pagePath, props? }. */
export async function addWidgetInstance(siteId: string, body: unknown) {
  const ctx = await loadEditableSite(siteId);
  await assertNoPendingPlan(siteId);

  const b = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  const name = requireName(b.widget);
  const pagePath = requirePagePath(ctx.bp, b.pagePath);
  const props = normalizeProps(name, b.props);
  const instance: BlueprintWidgetRef = { id: uniqueInstanceId(ctx.bp, name), widget: name, pagePath, props };
  ctx.bp.widgets.push(instance);
  const { versionNo } = await commitWidgets(siteId, ctx.spec, ctx.bp, `widgets: add ${name}`);
  return { instance, versionNo };
}

/** PATCH /api/sites/[id]/widgets/[widgetId] — move page and/or edit props.
 *  Each instance keeps its OWN settings (definition/instance separation). */
export async function updateWidgetInstance(siteId: string, widgetId: string, body: unknown) {
  const ctx = await loadEditableSite(siteId);
  await assertNoPendingPlan(siteId);

  const ref = ctx.bp.widgets.find((w) => w.id === widgetId);
  if (!ref) throw new WidgetInstanceError("WIDGET_INSTANCE_NOT_FOUND", `Widget instance "${widgetId}" not found.`);

  const b = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  if (b.pagePath !== undefined) ref.pagePath = requirePagePath(ctx.bp, b.pagePath);
  if (b.props !== undefined) ref.props = normalizeProps(ref.widget, b.props);
  const { versionNo } = await commitWidgets(siteId, ctx.spec, ctx.bp, `widgets: update ${ref.widget}`);
  return { instance: ref, versionNo };
}

/** DELETE /api/sites/[id]/widgets/[widgetId] — remove the instance. The page
 *  HTML keeps its empty placeholder container, which the injection neutralizes
 *  (unknown slot) — no rebuild needed. */
export async function deleteWidgetInstance(siteId: string, widgetId: string) {
  const ctx = await loadEditableSite(siteId);
  await assertNoPendingPlan(siteId);

  const before = ctx.bp.widgets.length;
  ctx.bp.widgets = ctx.bp.widgets.filter((w) => w.id !== widgetId);
  if (ctx.bp.widgets.length === before) {
    throw new WidgetInstanceError("WIDGET_INSTANCE_NOT_FOUND", `Widget instance "${widgetId}" not found.`);
  }
  const { versionNo } = await commitWidgets(siteId, ctx.spec, ctx.bp, "widgets: delete");
  return { versionNo };
}
