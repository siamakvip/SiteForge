// Site collaboration (workspace redesign): owner-managed per-site access.
//
// GET    /api/sites/[id]/team              → member list (owner only)
// POST   /api/sites/[id]/team              → invite: { email, role }
// PATCH  /api/sites/[id]/team              → change role: { userId, role }
// DELETE /api/sites/[id]/team?userId=      → remove member (owner only)
//
// OWNERSHIP SEPARATION: only the OWNER (or a platform admin) manages the
// team; collaborators — even MANAGERS — never receive these powers. Invites
// target registered users by email (the invited user must already have a
// SiteForge account; access activates immediately and shows up in their
// workspace sidebar).

import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";
import { getSiteMembership, roleAtLeast } from "@/modules/identity/site-access";

type TeamRole = "EDITOR" | "MANAGER";

function isTeamRole(v: unknown): v is TeamRole {
  return v === "EDITOR" || v === "MANAGER";
}

async function requireOwner(id: string, user: { id: string; role: string }) {
  const membership = await getSiteMembership(id, user, { id: true, ownerId: true, status: true });
  if (!membership || !roleAtLeast(membership.role, "OWNER")) return null;
  return membership;
}

async function memberPayload(id: string) {
  const rows = await db.siteCollaborator.findMany({
    where: { siteId: id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      userId: true,
      role: true,
      status: true,
      createdAt: true,
      user: { select: { email: true, name: true, suspended: true } },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    userId: r.userId,
    role: r.role,
    status: r.status,
    createdAt: r.createdAt,
    name: r.user.name,
    email: r.user.email,
    suspended: r.user.suspended,
  }));
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  try {
    if (!(await requireOwner(id, guard.user))) return bad("Site not found.", 404);
    return ok({ members: await memberPayload(id) });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  try {
    const membership = await requireOwner(id, guard.user);
    if (!membership) return bad("Site not found.", 404);

    const body = (await req.json().catch(() => null)) as { email?: string; role?: string } | null;
    const email = body?.email?.trim().toLowerCase() ?? "";
    if (!email || !email.includes("@")) return bad("A valid email is required.", 400, "TEAM_INVALID_EMAIL");
    if (!isTeamRole(body?.role)) return bad("role must be EDITOR or MANAGER.", 400, "TEAM_INVALID_ROLE");

    const target = await db.user.findUnique({ where: { email } });
    if (!target) return bad("No SiteForge account uses this email.", 400, "TEAM_USER_NOT_FOUND");
    if (target.id === membership.site.ownerId) return bad("This user is the site's owner.", 400, "TEAM_IS_OWNER");

    const existing = await db.siteCollaborator.findUnique({
      where: { siteId_userId: { siteId: id, userId: target.id } },
    });
    if (existing) return bad("This user is already a member of the site.", 409, "TEAM_ALREADY_MEMBER");

    await db.siteCollaborator.create({
      data: { siteId: id, userId: target.id, role: body!.role as TeamRole, status: "ACCEPTED", invitedBy: guard.user.id },
    });
    return ok({ members: await memberPayload(id) }, 201);
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  try {
    if (!(await requireOwner(id, guard.user))) return bad("Site not found.", 404);
    const body = (await req.json().catch(() => null)) as { userId?: string; role?: string } | null;
    if (!body?.userId) return bad("userId is required.", 400);
    if (!isTeamRole(body.role)) return bad("role must be EDITOR or MANAGER.", 400, "TEAM_INVALID_ROLE");
    const existing = await db.siteCollaborator.findUnique({
      where: { siteId_userId: { siteId: id, userId: body.userId } },
    });
    if (!existing) return bad("Member not found.", 404, "TEAM_MEMBER_NOT_FOUND");
    await db.siteCollaborator.update({ where: { id: existing.id }, data: { role: body.role as TeamRole } });
    return ok({ members: await memberPayload(id) });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;
  try {
    if (!(await requireOwner(id, guard.user))) return bad("Site not found.", 404);
    const userId = new URL(req.url).searchParams.get("userId");
    if (!userId) return bad("userId is required.", 400);
    const existing = await db.siteCollaborator.findUnique({
      where: { siteId_userId: { siteId: id, userId } },
    });
    if (!existing) return bad("Member not found.", 404, "TEAM_MEMBER_NOT_FOUND");
    await db.siteCollaborator.delete({ where: { id: existing.id } });
    return ok({ members: await memberPayload(id) });
  } catch (e) {
    return errorResponse(e);
  }
}
