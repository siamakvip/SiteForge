import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { statusKey } from "@/i18n/client";
import { DeleteSiteButton } from "@/components/delete-site-button";
import { Eye, ExternalLink, FileText, History, Rocket } from "lucide-react";
import Link from "next/link";

export default async function SitesPage() {
  const user = await requirePageUser();
  const { t, locale } = await getT();
  // Management essentials: soft-deleted sites are invisible to the owner —
  // they 404 on every owner route and don't count toward the plan limit.
  const sites = await db.site.findMany({
    where: { ownerId: user.id, status: { not: "DELETED" } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{t("dash.sitesTitle")}</h1>
        <p className="mt-1.5 text-sm text-slate-400">{t("dash.sitesSub")}</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface/60">
        {sites.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-slate-400">{t("dash.noSites")}</p>
            <Link href="/dashboard/new" className="btn-grad mt-5 inline-flex h-11 items-center rounded-xl px-6 text-sm font-semibold text-white">
              {t("dash.createSite")}
            </Link>
          </div>
        ) : (
          <div className="scroll-slim overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wider text-slate-500">
                  <th scope="col" className="px-5 py-3.5 text-start font-medium">{t("common.name")}</th>
                  <th scope="col" className="px-5 py-3.5 text-start font-medium">{t("common.status")}</th>
                  <th scope="col" className="px-5 py-3.5 text-start font-medium">{t("common.created")}</th>
                  <th scope="col" className="px-5 py-3.5 text-end font-medium">{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {sites.map((s) => (
                  <tr key={s.id} className="border-b border-line/60 transition-colors last:border-0 hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-medium text-white">{s.name}</td>
                    <td className="px-5 py-3.5">
                      <Badge tone={s.status}>{t(statusKey(s.status))}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">{formatDate(s.createdAt, locale)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        {s.status === "PLANNING" && s.specJson ? (
                          <Link
                            href={`/dashboard/sites/${s.id}/plan`}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white/[0.02] px-3 text-xs text-slate-200 hover:bg-white/[0.06]"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            {t("sites.viewPlan")}
                          </Link>
                        ) : null}
                        {s.status === "PLANNING" && !s.specJson ? (
                          <Link
                            href={`/dashboard/sites/${s.id}/planning`}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white/[0.02] px-3 text-xs text-slate-200 hover:bg-white/[0.06]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            {t("sites.progress")}
                          </Link>
                        ) : null}
                        {s.status === "BUILDING" ? (
                          <Link
                            href={`/dashboard/sites/${s.id}/building`}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white/[0.02] px-3 text-xs text-slate-200 hover:bg-white/[0.06]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            {t("sites.progress")}
                          </Link>
                        ) : null}
                        {s.status === "READY" ? (
                          <>
                            <Link
                              href={`/dashboard/sites/${s.id}/content`}
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white/[0.02] px-3 text-xs text-slate-200 hover:bg-white/[0.06]"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              {t("sites.content")}
                            </Link>
                            <Link
                              href={`/dashboard/sites/${s.id}/versions`}
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white/[0.02] px-3 text-xs text-slate-200 hover:bg-white/[0.06]"
                            >
                              <History className="h-3.5 w-3.5" />
                              {t("ver.versions")}
                            </Link>
                            <Link
                              href={`/dashboard/sites/${s.id}/publish`}
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white/[0.02] px-3 text-xs text-slate-200 hover:bg-white/[0.06]"
                            >
                              <Rocket className="h-3.5 w-3.5" />
                              {t("sites.publish")}
                            </Link>
                            <Link
                              href={`/preview/${s.ownerId}/${s.slug}`}
                              className="btn-grad inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-white"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              {t("sites.preview")}
                            </Link>
                          </>
                        ) : null}
                        {s.status === "FAILED" ? (
                          s.specJson ? (
                            <Link
                              href={`/dashboard/sites/${s.id}/building`}
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-500/25 bg-red-500/10 px-3 text-xs text-red-300 hover:bg-red-500/20"
                            >
                              {t("build.retry")}
                            </Link>
                          ) : (
                            // Failed plan shell — retry lives on the planning page.
                            <Link
                              href={`/dashboard/sites/${s.id}/planning`}
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-500/25 bg-red-500/10 px-3 text-xs text-red-300 hover:bg-red-500/20"
                            >
                              {t("planjob.retry")}
                            </Link>
                          )
                        ) : null}
                        <DeleteSiteButton siteId={s.id} locale={locale} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
