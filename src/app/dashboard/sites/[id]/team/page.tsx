import { notFound } from "next/navigation";
import { Users } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getSiteMembership, roleAtLeast } from "@/modules/identity/site-access";
import { db } from "@/lib/db";
import { TeamManager, type TeamMemberUI } from "@/components/team-manager";

export const dynamic = "force-dynamic";

// Team & access (workspace redesign): OWNER-only page — ownership and
// management access stay separate, so even a MANAGER collaborator cannot see
// this page (notFound, same as a stranger).
export default async function TeamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const membership = await getSiteMembership(id, user, { id: true, ownerId: true, status: true, name: true });
  if (!membership || !roleAtLeast(membership.role, "OWNER")) notFound();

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
  const members: TeamMemberUI[] = rows.map((r) => ({
    id: r.id,
    userId: r.userId,
    role: r.role,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    name: r.user.name,
    email: r.user.email,
    suspended: r.user.suspended,
  }));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-white sm:text-3xl">
          <Users className="h-6 w-6 text-indigo-300" />
          {t("team.title")} — {membership.site.name}
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">{t("team.subtitle")}</p>
      </div>
      <TeamManager siteId={id} locale={locale} initialMembers={members} />
    </div>
  );
}
