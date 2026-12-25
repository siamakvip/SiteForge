import { notFound } from "next/navigation";
import Link from "next/link";
import { History, Eye } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getSiteForOwnerOrAdmin } from "@/modules/builder/site-service";
import { listVersions } from "@/modules/builder/versioning";
import { VersionActions } from "@/components/version-actions";
export default async function VersionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const site = await getSiteForOwnerOrAdmin(id, user);
  if (!site) notFound();
  const { versions, currentVersionNo } = await listVersions(id);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            {t("ver.title")} — {site.name}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-400">{t("ver.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/dashboard/sites/${site.id}/content`}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-4 text-sm text-slate-200 hover:bg-white/[0.06]"
          >
            {t("sites.content")}
          </Link>
          <Link
            href={`/preview/${site.ownerId}/${site.slug}`}
            className="btn-grad inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white"
          >
            <Eye className="h-4 w-4" />
            {t("sites.preview")}
          </Link>
        </div>
      </div>

      {versions.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface/60 p-10 text-center text-sm text-slate-400">
          <History className="mx-auto mb-3 h-8 w-8 text-slate-600" />
          {t("ver.empty")}
        </div>
      ) : (
        <VersionActions
            siteId={site.id}
            versions={versions.map((v) => ({
              versionNo: v.versionNo,
              label: v.label,
              isCurrent: v.versionNo === currentVersionNo,
            }))}
            labels={{
              current: t("ver.current"),
              rename: t("ver.rename"),
              save: t("ver.save"),
              cancel: t("ver.cancel"),
              diff: t("ver.diff"),
              diffFrom: t("ver.diffFrom"),
              diffTo: t("ver.diffTo"),
              diffEmpty: t("ver.diffEmpty"),
              diffFailed: t("ver.diffFailed"),
              loading: t("ver.diffLoad"),
              kind: {
                brand: t("ver.kind.brand"),
                design: t("ver.kind.design"),
                nav: t("ver.kind.nav"),
                footer: t("ver.kind.footer"),
                contentTypes: t("ver.kind.contentTypes"),
                pageAdded: t("ver.kind.pageAdded"),
                pageRemoved: t("ver.kind.pageRemoved"),
                sectionAdded: t("ver.kind.sectionAdded"),
                sectionRemoved: t("ver.kind.sectionRemoved"),
                sectionMoved: t("ver.kind.sectionMoved"),
                sectionChanged: t("ver.kind.sectionChanged"),
                seoChanged: t("ver.kind.seoChanged"),
              },
              restore: t("ver.restore"),
              restoreConfirm: t("ver.restoreConfirm"),
              restored: t("ver.restored"),
              restoreFailed: t("ver.restoreFailed"),
              restoreLocked: t("ver.locked"),
              preview: t("ver.preview"),
            }}
          />
      )}
    </div>
  );
}
