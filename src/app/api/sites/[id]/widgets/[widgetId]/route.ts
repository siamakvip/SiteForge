// One widget instance (roadmap V4 — Schema Dashboard, zero-token):
// PATCH  /api/sites/[id]/widgets/[widgetId]  → move page and/or edit props
//        body: { pagePath?: slug, props?: object }  (instance-level settings)
// DELETE /api/sites/[id]/widgets/[widgetId]  → remove the instance

import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";
import {
  WidgetInstanceError,
  deleteWidgetInstance,
  updateWidgetInstance,
} from "@/modules/widgets/service";

async function guardSite(reqSiteId: string, userId: string, isAdmin: boolean) {
  const site = await db.site.findUnique({ where: { id: reqSiteId } });
  if (!site || (site.ownerId !== userId && !isAdmin)) return null;
  return site;
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; widgetId: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id, widgetId } = await params;

  const site = await guardSite(id, guard.user.id, guard.user.role === "ADMIN");
  if (!site) return bad("Site not found.", 404);

  try {
    const body = await req.json().catch(() => null);
    return ok(await updateWidgetInstance(id, widgetId, body));
  } catch (e) {
    if (e instanceof WidgetInstanceError) {
      const status =
        e.code === "PENDING_PLAN_LOCK" ? 409 : e.code === "WIDGET_INSTANCE_NOT_FOUND" ? 404 : 400;
      return bad(e.message, status, e.code);
    }
    return errorResponse(e);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; widgetId: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id, widgetId } = await params;

  const site = await guardSite(id, guard.user.id, guard.user.role === "ADMIN");
  if (!site) return bad("Site not found.", 404);

  try {
    return ok(await deleteWidgetInstance(id, widgetId));
  } catch (e) {
    if (e instanceof WidgetInstanceError) {
      const status =
        e.code === "PENDING_PLAN_LOCK" ? 409 : e.code === "WIDGET_INSTANCE_NOT_FOUND" ? 404 : 400;
      return bad(e.message, status, e.code);
    }
    return errorResponse(e);
  }
}
