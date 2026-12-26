// Site widget instances (roadmap V4 — Schema Dashboard, zero-token):
// GET  /api/sites/[id]/widgets                 → pages + instances + catalog
// POST /api/sites/[id]/widgets                 → add one instance
//      body: { widget: name, pagePath: slug, props?: object }
//
// Every mutation is a blueprint data edit committed through commitSpec as a
// MANUAL version — no AI call, no rebuild; serve-time injection is live.

import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";
import {
  WidgetInstanceError,
  addWidgetInstance,
  listSiteWidgets,
} from "@/modules/widgets/service";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;

  const site = await db.site.findUnique({ where: { id } });
  if (!site || (site.ownerId !== guard.user.id && guard.user.role !== "ADMIN")) {
    return bad("Site not found.", 404);
  }
  return ok(await listSiteWidgets(id));
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;

  const site = await db.site.findUnique({ where: { id } });
  if (!site || (site.ownerId !== guard.user.id && guard.user.role !== "ADMIN")) {
    return bad("Site not found.", 404);
  }

  try {
    const body = await req.json().catch(() => null);
    return ok(await addWidgetInstance(id, body));
  } catch (e) {
    if (e instanceof WidgetInstanceError) {
      return bad(e.message, e.code === "PENDING_PLAN_LOCK" ? 409 : e.code === "SITE_NOT_FOUND" ? 404 : 400, e.code);
    }
    return errorResponse(e);
  }
}
