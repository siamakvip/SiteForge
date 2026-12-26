import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getSiteForOwnerOrAdmin, parseSpec } from "@/modules/builder/site-service";
import { ArchiveManager } from "@/components/archive-manager";
import Link from "next/link";
import { Frame, History, Images, Layers, MousePointerClick, Rocket } from "lucide-react";

// Advanced media archive (roadmap V7) — per-site image inventory with
// search, kind/tag filters, stats, metadata editing and usage-tracked delete.
// Zero-token: every operation here is plain data handling.
export default async function ArchivePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const site = await getSiteForOwnerOrAdmin(id, user);
  if (!site) notFound();
  const spec = await parseSpec(site);
  if (!spec || site.status !== "READY") notFound();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-white sm:text-3xl">
            <Images className="h-6 w-6 text-indigo-300" />
            {t("med.title")} — {site.name}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">{t("med.subtitle")}</p>
        </div>
        <Link
          href={`/dashboard/sites/${site.id}/editor`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-4 text-sm text-slate-200 hover:bg-white/[0.06]"
        >
          <MousePointerClick className="h-4 w-4" />
          {t("sec.title")}
        </Link>
        <Link
          href={`/dashboard/sites/${site.id}/widgets`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-4 text-sm text-slate-200 hover:bg-white/[0.06]"
        >
          <Layers className="h-4 w-4" />
          {t("wg.title")}
        </Link>
        <Link
          href={`/dashboard/sites/${site.id}/content`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-4 text-sm text-slate-200 hover:bg-white/[0.06]"
        >
          <Frame className="h-4 w-4" />
          {t("cm.title")}
        </Link>
        <Link
          href={`/dashboard/sites/${site.id}/versions`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-4 text-sm text-slate-200 hover:bg-white/[0.06]"
        >
          <History className="h-4 w-4" />
          {t("ver.title")}
        </Link>
        <Link
          href={`/dashboard/sites/${site.id}/publish`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-4 text-sm text-slate-200 hover:bg-white/[0.06]"
        >
          <Rocket className="h-4 w-4" />
          {t("sites.publish")}
        </Link>
        <Link
          href={`/preview/${site.ownerId}/${site.slug}`}
          className="btn-grad inline-flex h-10 items-center rounded-xl px-4 text-sm font-semibold text-white"
        >
          {t("sites.preview")}
        </Link>
      </div>

      <ArchiveManager siteId={site.id} locale={locale} />
    </div>
  );
}
