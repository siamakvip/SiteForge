import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getSiteForOwnerOrAdmin, parseSpec } from "@/modules/builder/site-service";
import { getSiteMediaStatus } from "@/modules/media/service";
import { db } from "@/lib/db";
import { ContentManager, type ContentTypeUI } from "@/components/content-manager";
import { MediaStatusBar } from "@/components/media-status";
import Link from "next/link";
import { Frame, History, Images, Layers, MousePointerClick, Rocket } from "lucide-react";

export default async function ContentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const site = await getSiteForOwnerOrAdmin(id, user);
  if (!site) notFound();
  const spec = await parseSpec(site);
  if (!spec || site.status !== "READY") notFound();

  // Spec version lock (Phase 2): a PENDING ChangePlan freezes content-manager
  // saves so applying the plan later cannot silently overwrite these edits.
  const pendingPlans = await db.changePlan.count({ where: { siteId: site.id, status: "PENDING" } });
  const mediaStatus = await getSiteMediaStatus(site.id);

  const contentTypes: ContentTypeUI[] = (spec.contentTypes ?? []).map((ct) => ({
    name: ct.name,
    label: ct.label,
    fields: ct.fields,
    items: ct.items,
  }));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{t("cm.title")} — {site.name}</h1>
          <p className="mt-1.5 text-sm text-slate-400">{t("cm.subtitle")}</p>
        </div>
        <Link
          href={`/editor/${site.ownerId}/${site.slug}`}
          className="btn-grad inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white"
        >
          <MousePointerClick className="h-4 w-4" />
          {t("ve.editInEditor")}
        </Link>
        <Link
          href={`/dashboard/sites/${site.id}/editor`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-4 text-sm text-slate-200 hover:bg-white/[0.06]"
        >
          <Layers className="h-4 w-4" />
          {t("sec.titleStructured")}
        </Link>
        <Link
          href={`/dashboard/sites/${site.id}/widgets`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-4 text-sm text-slate-200 hover:bg-white/[0.06]"
        >
          <Layers className="h-4 w-4" />
          {t("wg.title")}
        </Link>
        <Link
          href={`/dashboard/sites/${site.id}/archive`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-4 text-sm text-slate-200 hover:bg-white/[0.06]"
        >
          <Images className="h-4 w-4" />
          {t("med.title")}
        </Link>
        <Link
          href={`/dashboard/sites/${site.id}/shell`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-4 text-sm text-slate-200 hover:bg-white/[0.06]"
        >
          <Frame className="h-4 w-4" />
          {t("sh.title")}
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
      <MediaStatusBar siteId={site.id} locale={locale} status={mediaStatus} locked={pendingPlans > 0} />
      <ContentManager siteId={site.id} locale={locale} contentTypes={contentTypes} locked={pendingPlans > 0} />
    </div>
  );
}
