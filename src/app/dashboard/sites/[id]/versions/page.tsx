import { notFound } from "next/navigation";
import Link from "next/link";
import { History, Eye } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import type { TranslationKey } from "@/i18n/en";
import { getSiteForOwnerOrAdmin } from "@/modules/builder/site-service";
import { listVersions } from "@/modules/builder/versioning";
import { RestoreVersionButton } from "@/components/restore-version-button";
import { formatDate } from "@/lib/utils";

export default async function VersionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const site = await getSiteForOwnerOrAdmin(id, user);
  if (!site) notFound();
  const { versions, currentVersionNo } = await listVersions(id);

  const sourceLabel = (source: string) => t(("ver.source." + source) as TranslationKey);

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
        <ol className="space-y-3">
          {versions.map((v) => (
            <li
              key={v.versionNo}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-surface/60 p-4 ${
                v.isCurrent ? "border-indigo-400/40 bg-indigo-400/[0.04]" : "border-line"
              }`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg border border-line bg-white/[0.04] px-2 py-0.5 font-mono text-xs text-slate-300">
                    v{v.versionNo}
                  </span>
                  <span className="rounded-lg border border-indigo-400/30 bg-indigo-400/10 px-2 py-0.5 text-xs text-indigo-200">
                    {sourceLabel(v.source)}
                  </span>
                  {v.isCurrent ? (
                    <span className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-xs text-emerald-300">
                      {t("ver.current")}
                    </span>
                  ) : null}
                  {v.label ? <span className="truncate text-xs text-slate-500">{v.label}</span> : null}
                </div>
                <p className="mt-1.5 text-xs text-slate-500">{formatDate(v.createdAt, locale)}</p>
              </div>
              {!v.isCurrent ? (
                <RestoreVersionButton
                  siteId={site.id}
                  versionNo={v.versionNo}
                  label={t("ver.restore")}
                  confirmText={t("ver.restoreConfirm")}
                  successText={t("ver.restored")}
                  errorText={t("ver.restoreFailed")}
                  lockText={t("ver.locked")}
                />
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
