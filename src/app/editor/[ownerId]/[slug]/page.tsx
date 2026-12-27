// Visual Editor (roadmap V8 — the redesign): the site's OWN preview becomes
// the editing surface, with the AI chat + task queue docked beside it.
//
// Layout: [top bar: pages · tools · undo/redo · version] [canvas] [rail:
// chat / tasks / inspector]. This route is the shell — the experience lives
// in components/editor/preview-editor.tsx (client).

import { notFound, redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { loadEditorState } from "@/modules/editor/state";
import { PreviewEditor } from "@/components/editor/preview-editor";

export const dynamic = "force-dynamic";

export default async function VisualEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ ownerId: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { ownerId, slug } = await params;
  const sp = await searchParams;
  const user = await requirePageUser();

  // The slug param arrives percent-encoded (Persian slugs) — match the DB the
  // same way the preview routes do.
  let siteSlug = slug;
  try {
    siteSlug = decodeURIComponent(slug);
  } catch {
    /* keep raw */
  }
  const site = await dbSiteBySlug(ownerId, siteSlug);
  if (!site) notFound();

  // Editor access = editor member (owner / admin / accepted collaborator with
  // an EDITOR or MANAGER site role). Anyone else just gets the public preview.
  const { requireSiteMember } = await import("@/modules/identity/site-access");
  const member = await requireSiteMember<{ id: string }>(site.id, user, "EDITOR", { id: true, ownerId: true, status: true });
  if (!member) redirect(`/preview/${ownerId}/${slug}`);
  const memberRole = member.role;

  const state = await loadEditorState(site.id);
  if (!state) notFound();
  if (state.status !== "READY") redirect(`/preview/${ownerId}/${slug}`);

  const initialPage = typeof sp.page === "string" ? sp.page : "";

  return (
    <div className="h-screen overflow-hidden bg-[#07070d]">
      <PreviewEditor initial={state} initialPage={initialPage} role={memberRole} />
    </div>
  );
}

async function dbSiteBySlug(ownerId: string, slug: string) {
  const { db } = await import("@/lib/db");
  return db.site.findUnique({
    where: { ownerId_slug: { ownerId, slug } },
    select: { id: true, ownerId: true, slug: true, status: true },
  });
}
