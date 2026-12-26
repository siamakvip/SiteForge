// Site page sections (roadmap V6 — Visual Editor, zero-token):
// GET /api/sites/[id]/sections → pages + current sections + editor catalog
// PUT /api/sites/[id]/sections → replace ONE page's section list
//      body: { pagePath: slug, sections: [{ id?, type, variant?, props? }] }
//
// Every save is a spec data edit committed through commitSpec as a MANUAL
// version — no AI call. Bundle-engine sites materialize the edit with the
// existing REVISION build (the editor links that action explicitly).

import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";
import { SectionError, listSiteSections, savePageSections } from "@/modules/sections/service";

async function guardSite(siteId: string, userId: string, isAdmin: boolean) {
  const site = await db.site.findUnique({ where: { id: siteId } });
  if (!site || (site.ownerId !== userId && !isAdmin)) return null;
  return site;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;

  const site = await guardSite(id, guard.user.id, guard.user.role === "ADMIN");
  if (!site) return bad("Site not found.", 404);

  return ok(await listSiteSections(id));
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;

  const site = await guardSite(id, guard.user.id, guard.user.role === "ADMIN");
  if (!site) return bad("Site not found.", 404);

  try {
    const body = await req.json().catch(() => null);
    return ok(await savePageSections(id, body));
  } catch (e) {
    if (e instanceof SectionError) {
      const status =
        e.code === "PENDING_PLAN_LOCK" ? 409 : e.code === "SITE_NOT_FOUND" ? 404 : 400;
      return bad(e.message, status, e.code);
    }
    return errorResponse(e);
  }
}
