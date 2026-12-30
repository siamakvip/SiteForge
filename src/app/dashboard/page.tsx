import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { db } from "@/lib/db";
import { getUserMonthUsage } from "@/modules/analytics/usage";
import { formatDate, formatNumber } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { statusKey } from "@/i18n/client";
import { CreditCard, Folder, Plus, Sparkles, Zap } from "lucide-react";
import { GrowthSlot } from "@/components/growth/growth-slot";

export default async function DashboardPage() {
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const [sitesCount, recent, usage] = await Promise.all([
    // Management essentials: soft-deleted sites are invisible to the owner —
    // they don't count as "my sites" and never appear in the recent list.
    db.site.count({ where: { ownerId: user.id, status: { not: "DELETED" } } }),
    db.site.findMany({ where: { ownerId: user.id, status: { not: "DELETED" } }, orderBy: { createdAt: "desc" }, take: 5 }),
    getUserMonthUsage(user.id),
  ]);

  const pct = usage.quota > 0 ? Math.round((usage.totalTokens / usage.quota) * 100) : 0;
  const numLocale = locale === "fa" ? "fa-IR" : "en-US";

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          {t("dash.welcome")}, {user.name}
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">{t("dash.welcomeSub")}</p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-surface/60 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <Folder className="h-3.5 w-3.5" /> {t("dash.stat.sites")}
          </div>
          <p className="mt-3 text-3xl font-extrabold text-white">{formatNumber(sitesCount, numLocale)}</p>
        </div>

        <div className="rounded-2xl border border-line bg-surface/60 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <Zap className="h-3.5 w-3.5" /> {t("dash.stat.tokens")}
          </div>
          <p className="mt-3 text-2xl font-extrabold text-white">
            {formatNumber(usage.totalTokens, numLocale)}
            <span className="ms-2 text-sm font-medium text-slate-500">
              {t("usage.of")} {formatNumber(usage.quota, numLocale)}
            </span>
          </p>
          <Progress value={pct} className="mt-3" />
          <p className="mt-2 text-xs text-slate-500">{pct}% {t("usage.quotaLeft")}</p>
        </div>

        <div className="rounded-2xl border border-line bg-surface/60 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <CreditCard className="h-3.5 w-3.5" /> {t("dash.stat.plan")}
          </div>
          <p className="mt-3 text-2xl font-extrabold text-white">{usage.planName}</p>
          <Link href="/dashboard/billing" className="mt-2 inline-block text-xs font-medium text-indigo-300 hover:text-indigo-200">
            {t("bill.changePlan")}
          </Link>
        </div>
      </div>

      {/* Onboarding (Phase 4): a first-time checklist shown until the user
          creates their first site — the S1→S5 journey in four steps. */}
      {sitesCount === 0 ? (
        <div className="rounded-2xl border border-line bg-surface/60 p-6">
          <h2 className="text-sm font-semibold text-white">{t("dash.onboard.title")}</h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-2">
            {(["1", "2", "3", "4"] as const).map((n) => (
              <li key={n} className="flex items-start gap-3 rounded-xl border border-line bg-white/[0.02] p-3.5">
                <span className="btn-grad grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold text-white">
                  {locale === "fa" ? ["۱", "۲", "۳", "۴"][Number(n) - 1] : n}
                </span>
                <div>
                  <p className="text-sm font-medium text-white">{t(`dash.onboard.s${n}Title`)}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{t(`dash.onboard.s${n}Body`)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {/* Quick action */}
      <div className="noise hero-mesh relative overflow-hidden rounded-2xl border border-line p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white">{t("dash.createSite")}</h2>
            <p className="mt-1.5 max-w-md text-sm text-slate-400">{t("dash.createNow")}</p>
          </div>
          <Link
            href="/dashboard/new"
            className="btn-grad inline-flex h-12 items-center gap-2 rounded-xl px-7 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            {t("dash.createSite")}
          </Link>
        </div>
        <span className="btn-grad mt-5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-white">
          <Sparkles className="h-3 w-3" />
          {t("dash.aiPowered")}
        </span>
      </div>

      {/* Growth engine: special offer banner + ranked suggestions. Renders
          nothing when no offer is eligible — never an empty section. */}
      <GrowthSlot placement="dashboard" variant="banner" locale={locale} />
      <GrowthSlot
        placement="dashboard_recommended"
        variant="card"
        limit={2}
        locale={locale}
        showHeading
      />

      {/* Recent sites */}
      <div className="rounded-2xl border border-line bg-surface/60">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-sm font-semibold text-white">{t("dash.recent")}</h2>
          <Link href="/dashboard/sites" className="text-xs font-medium text-indigo-300 hover:text-indigo-200">
            {t("dash.viewAll")}
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">{t("dash.noSites")}</p>
        ) : (
          <ul>
            {recent.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 border-b border-line/60 px-5 py-3.5 last:border-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{s.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{formatDate(s.createdAt, locale)}</p>
                </div>
                <Badge tone={s.status}>{t(statusKey(s.status))}</Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
