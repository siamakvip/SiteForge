import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getSiteForOwnerOrAdmin } from "@/modules/builder/site-service";
import { getVersionDetail } from "@/modules/builder/versioning";
import { SiteRenderer } from "@/modules/runtime-engine/renderer";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

/**
 * Phase 5 (advanced versioning): read-only preview of a stored spec version.
 * Renders the HISTORICAL spec with the standard renderer — no chat panel, no
 * tracking, clearly flagged as a snapshot. Owner/admin only.
 */
export default async function VersionPreviewPage({
  params,
}: {
  params: Promise<{ id: string; versionNo: string }>;
}) {
  const { id, versionNo } = await params;
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const site = await getSiteForOwnerOrAdmin(id, user);
  if (!site) notFound();

  const n = Number(versionNo);
  if (!Number.isInteger(n) || n < 1) notFound();

  let detail: Awaited<ReturnType<typeof getVersionDetail>> | null = null;
  try {
    detail = await getVersionDetail(site.id, n);
  } catch {
    notFound();
  }
  const spec = detail!.spec;
  const basePath = `/dashboard/sites/${site.id}/versions/${n}/preview`;

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/25 bg-amber-500/[0.1] px-4 py-2 backdrop-blur">
        <div className="flex items-center gap-2 text-xs font-medium text-amber-200">
          <Lock className="h-3.5 w-3.5" />
          <span>
            {t("ver.previewBanner")} v{n}
            {detail!.label ? ` — ${detail!.label}` : ""} · {formatDate(detail!.createdAt, locale)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/dashboard/sites/${site.id}/versions`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white/[0.04] px-3 py-1.5 text-xs text-slate-200 hover:bg-white/[0.08]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("ver.title")}
          </Link>
        </div>
      </div>
      {/* Read-only render: no ChatPanel, no TrackView — a snapshot, not the live site. */}
      <SiteRenderer spec={spec} activeSlug={spec.pages[0]?.slug ?? "home"} basePath={basePath} />
    </div>
  );
}
