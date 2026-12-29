// The standalone Section Editor was MERGED into Edit in Preview (one unified
// editing environment): its Sections tab now lives next to Settings in the
// manual edit mode of /editor/[ownerId]/[slug]. This URL remains as a
// permanent redirect so old links (sidebar history, archive header) still
// land in the merged editor.
import { notFound, redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getSiteForEditor } from "@/modules/builder/site-service";

export default async function EditorRedirectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const site = await getSiteForEditor(id, user);
  if (!site) notFound();
  // Slugs may be non-ASCII (Persian safeSlug) — a raw non-ASCII Location
  // header throws ERR_INVALID_CHAR, so the path segment must be encoded.
  // The /editor route decodes the param back before the DB lookup.
  redirect(`/editor/${site.ownerId}/${encodeURIComponent(site.slug)}`);
}
