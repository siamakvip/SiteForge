// Shared Shell (roadmap V1, zero-token):
// GET   /api/sites/[id]/shell → effective shell + pages + engine
// PATCH /api/sites/[id]/shell → update the shell definition (pure blueprint
//                               data edit → MANUAL ledger version, live at
//                               the next request — no AI, no rebuild)

import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";
import { ShellUpdateError, getSiteShell, updateSiteShell } from "@/modules/shell/service";

async function guardSite(id: string, userId: string, role: string) {
  const site = await db.site.findUnique({ where: { id } });
  if (!site || (site.ownerId !== userId && role !== "ADMIN")) {
    return null;
  }
  return site;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;

  const site = await guardSite(id, guard.user.id, guard.user.role);
  if (!site) return bad("Site not found.", 404);

  try {
    return ok(await getSiteShell(id));
  } catch (e) {
    if (e instanceof ShellUpdateError) {
      return bad(e.message, e.code === "SITE_NOT_FOUND" ? 404 : 409, e.code);
    }
    return errorResponse(e);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;

  const site = await guardSite(id, guard.user.id, guard.user.role);
  if (!site) return bad("Site not found.", 404);

  try {
    const body = await req.json().catch(() => null);
    return ok(await updateSiteShell(id, body));
  } catch (e) {
    if (e instanceof ShellUpdateError) {
      const status =
        e.code === "SITE_NOT_FOUND"
          ? 404
          : e.code === "PENDING_PLAN_LOCK"
            ? 409
            : e.code === "INVALID_PAYLOAD"
              ? 400
              : 409;
      return bad(e.message, status, e.code);
    }
    return errorResponse(e);
  }
}
