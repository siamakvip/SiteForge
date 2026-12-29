// Site access layer (workspace redesign): resolves a user's role on ONE site
// across three sources — account ownership (ownerId), per-site collaboration
// (SiteCollaborator rows) and the platform ADMIN role.
//
// Ownership and management access are deliberately SEPARATE: a collaborator
// can edit or even manage a site they do not own, while the owner keeps
// ownership-level powers (delete, collaborator management, billing) that no
// collaborator ever receives.
//
// Role ladder: EDITOR < MANAGER < OWNER (ADMIN passes every check).

export type SiteMemberRole = "EDITOR" | "MANAGER" | "OWNER" | "ADMIN";

const LADDER: Record<Exclude<SiteMemberRole, "ADMIN">, number> = {
  EDITOR: 1,
  MANAGER: 2,
  OWNER: 3,
};

export type SiteMember = {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  status: string;
  published: boolean;
};

export type SiteMembership<T = SiteMember> = {
  site: T;
  role: SiteMemberRole;
};

export function roleAtLeast(role: SiteMemberRole, min: Exclude<SiteMemberRole, "ADMIN">): boolean {
  if (role === "ADMIN") return true;
  return LADDER[role] >= LADDER[min];
}

/**
 * Resolve the caller's membership on a site. Returns null when the site does
 * not exist, is soft-deleted (non-admin), or the caller has no relation to it
 * (owner, accepted collaborator, or admin).
 */
export async function getSiteMembership<T = SiteMember>(
  siteId: string,
  user: { id: string; role: string },
  select?: Record<string, boolean>
): Promise<SiteMembership<T> | null> {
  const { db } = await import("@/lib/db");
  type SiteRow = { id: string; ownerId: string; status: string };
  // No select = the FULL site row (parity with the old owner-or-admin guard,
  // whose callers read specJson/blueprintJson/... freely). The membership
  // check below only needs status/ownerId, which the full row always carries.
  const site: SiteRow | null = select
    ? ((await db.site.findUnique({ where: { id: siteId }, select: select as never })) as unknown as SiteRow | null)
    : ((await db.site.findUnique({ where: { id: siteId } })) as unknown as SiteRow | null);
  if (!site) return null;
  const isAdmin = user.role === "ADMIN";
  if (site.status === "DELETED" && !isAdmin) return null;
  if (site.ownerId === user.id) return { site: site as T, role: "OWNER" };
  if (isAdmin) return { site: site as T, role: "ADMIN" };
  const collab = await db.siteCollaborator.findUnique({
    where: { siteId_userId: { siteId, userId: user.id } },
    select: { role: true, status: true },
  });
  if (collab && collab.status === "ACCEPTED") {
    return { site: site as T, role: collab.role as SiteMemberRole };
  }
  return null;
}

/**
 * Page guard: the caller must hold AT LEAST `min` on the site; otherwise
 * Next's notFound() fires (same UX as the old owner-or-admin guard — a
 * stranger cannot distinguish "site missing" from "not yours").
 */
export async function requireSiteMember<T = SiteMember>(
  siteId: string,
  user: { id: string; role: string },
  min: Exclude<SiteMemberRole, "ADMIN"> = "EDITOR",
  select?: Record<string, boolean>
): Promise<SiteMembership<T> | null> {
  const membership = await getSiteMembership<T>(siteId, user, select);
  if (!membership) return null;
  if (!roleAtLeast(membership.role, min)) return null;
  return membership;
}

/**
 * API variant: returns null instead of redirecting — the caller maps it to
 * 404 (site-scoped routes) so strangers get the same opaque answer the
 * owner-only guards used to give.
 */
export async function apiSiteMember<T = SiteMember>(
  siteId: string,
  user: { id: string; role: string },
  min: Exclude<SiteMemberRole, "ADMIN"> = "EDITOR",
  select?: Record<string, boolean>
): Promise<SiteMembership<T> | null> {
  const membership = await getSiteMembership<T>(siteId, user, select);
  if (!membership) return null;
  if (!roleAtLeast(membership.role, min)) return null;
  return membership;
}

/**
 * Sites visible in the caller's workspace sidebar: owned sites plus sites
 * shared with them (accepted collaborators only). Soft-deleted sites are
 * excluded for non-admins, mirroring the owner guard.
 */
export type WorkspaceSite = {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  status: string;
  published: boolean;
  createdAt: Date;
  role: SiteMemberRole;
};

export async function listWorkspaceSites(
  user: { id: string; role: string }
): Promise<WorkspaceSite[]> {
  const { db } = await import("@/lib/db");
  const isAdmin = user.role === "ADMIN";
  const notDeleted = isAdmin ? undefined : { not: "DELETED" as const };

  const [owned, shared] = await Promise.all([
    db.site.findMany({
      where: { ownerId: user.id, status: notDeleted ?? { not: "DELETED" } },
      select: { id: true, ownerId: true, name: true, slug: true, status: true, published: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    }),
    db.siteCollaborator.findMany({
      where: { userId: user.id, status: "ACCEPTED", site: { status: notDeleted ?? { not: "DELETED" } } },
      select: {
        role: true,
        site: {
          select: { id: true, ownerId: true, name: true, slug: true, status: true, published: true, createdAt: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const out: WorkspaceSite[] = owned.map((s) => ({ ...s, role: "OWNER" as SiteMemberRole }));
  const ownedIds = new Set(owned.map((s) => s.id));
  for (const c of shared) {
    if (ownedIds.has(c.site.id)) continue;
    out.push({ ...c.site, role: c.role as SiteMemberRole });
  }
  return out;
}
