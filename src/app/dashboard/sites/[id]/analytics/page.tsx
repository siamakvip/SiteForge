// Phase 4 (roadmap): the owner's per-site visitor analytics — a simple,
// privacy-first stats page: daily views bar chart + top paths + referrer
// hosts. Data comes from first-party PageView rows recorded only on public
// routes (preview/dashboard views are never counted).

import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, BarChart3, Eye, Link2 } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getSiteForOwnerOrAdmin } from "@/modules/builder/site-service";
import { getViewStats } from "@/modules/analytics/views";
import { formatNumber } from "@/lib/utils";

const DAY_CHOICES = [7, 14, 30] as const;

export default async function AnalyticsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ days?: string }>;
}) {
  const { id } = await params;
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const site = await getSiteForOwnerOrAdmin(id, user);
  if (!site) notFound();

  const sp = await searchParams;
  const requested = Number(sp.days ?? "14");
  const days = DAY_CHOICES.includes(requested as (typeof DAY_CHOICES)[number]) ? requested : 14;

  const stats = await getViewStats(site.id, days);
  const numLocale = locale === "fa" ? "fa-IR" : "en-US";
  const max = Math.max(1, ...stats.days.map((d) => d.count));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-white sm:text-3xl">
            <BarChart3 className="h-6 w-6 text-indigo-300" />
            {t("an.title")} — {site.name}
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">{t("an.subtitle")}</p>
        </div>
        <Link
          href={`/dashboard/sites/${site.id}/publish`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-4 text-sm text-slate-200 hover:bg-white/[0.06]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("an.backToPublish")}
        </Link>
      </div>

      {/* Window selector */}
      <div className="flex items-center gap-2">
        {DAY_CHOICES.map((d) => (
          <Link
            key={d}
            href={`/dashboard/sites/${site.id}/analytics?days=${d}`}
            className={
              d === days
                ? "btn-grad inline-flex h-9 items-center rounded-xl px-4 text-xs font-semibold text-white"
                : "inline-flex h-9 items-center rounded-xl border border-line bg-white/[0.02] px-4 text-xs text-slate-300 hover:bg-white/[0.06]"
            }
          >
            {t(d === 7 ? "an.days7" : d === 14 ? "an.days14" : "an.days30")}
          </Link>
        ))}
      </div>

      {/* Total */}
      <div className="rounded-2xl border border-line bg-surface/60 p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
          <Eye className="h-3.5 w-3.5" /> {t("an.total")}
        </div>
        <p className="mt-2 text-4xl font-extrabold text-white">{formatNumber(stats.total, numLocale)}</p>

        {stats.total === 0 ? (
          <p className="mt-4 text-sm text-slate-500">{t("an.empty")}</p>
        ) : (
          <div className="mt-6 flex h-36 items-end gap-1" dir="ltr">
            {stats.days.map((d) => (
              <div key={d.day} className="group relative flex h-full flex-1 flex-col justify-end" title={`${d.day}: ${d.count}`}>
                <div
                  className="w-full rounded-t bg-indigo-500/70 transition-colors group-hover:bg-indigo-400"
                  style={{ height: `${Math.max(3, Math.round((d.count / max) * 100))}%` }}
                />
              </div>
            ))}
          </div>
        )}
        {stats.total > 0 ? (
          <div className="mt-2 flex justify-between text-[10px] text-slate-600" dir="ltr">
            <span>{stats.days[0]?.day}</span>
            <span>{stats.days[stats.days.length - 1]?.day}</span>
          </div>
        ) : null}
      </div>

      {/* Top paths + referrers */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface/60 p-5">
          <h2 className="text-sm font-semibold text-white">{t("an.topPaths")}</h2>
          {stats.topPaths.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">{t("an.noData")}</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {stats.topPaths.map((p) => (
                <li key={p.path} className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate font-mono text-xs text-slate-300" dir="ltr">{p.path}</span>
                  <span className="shrink-0 text-xs font-medium text-white">{formatNumber(p.count, numLocale)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-2xl border border-line bg-surface/60 p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
            <Link2 className="h-3.5 w-3.5 text-slate-400" />
            {t("an.topReferrers")}
          </h2>
          {stats.topReferrers.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">{t("an.noData")}</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {stats.topReferrers.map((r) => (
                <li key={r.referrer} className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate font-mono text-xs text-slate-300" dir="ltr">{r.referrer}</span>
                  <span className="shrink-0 text-xs font-medium text-white">{formatNumber(r.count, numLocale)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-[11px] leading-relaxed text-slate-600">{t("an.referrerNote")}</p>
        </div>
      </div>
    </div>
  );
}
