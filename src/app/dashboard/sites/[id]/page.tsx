import { notFound, redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { requireSiteMember } from "@/modules/identity/site-access";

export const dynamic = "force-dynamic";

// Site workspace root: resolves the selected site's status to the right
// working surface — one entry point for the sidebar panel's site switcher
// (and any /dashboard/sites/[id] link), so users never hit a bare 404.
export default async function SiteWorkspaceRoot({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const membership = await requireSiteMember(id, user, "EDITOR", { id: true, status: true, ownerId: true, slug: true });
  if (!membership) notFound();
  const { site } = membership;

  switch (site.status) {
    case "READY":
      redirect(`/dashboard/sites/${site.id}/content`);
      break;
    case "PLANNING":
    // DRAFT = the plan never finished (restored-from-trash legacy) — the
    // planning surface is the recovery path, never a bare 404.
    case "DRAFT":
      redirect(`/dashboard/sites/${site.id}/planning`);
      break;
    case "BUILDING":
    case "FAILED":
      redirect(`/dashboard/sites/${site.id}/building`);
      break;
    default:
      // Unknown status should never strand the user on a 404 — fall back to
      // the sites list (the drill-down panel is right there in the sidebar).
      redirect("/dashboard/sites");
  }
}
