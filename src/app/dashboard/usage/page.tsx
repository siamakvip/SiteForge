import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getUserMonthUsage } from "@/modules/analytics/usage";
import { formatNumber } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { AlertTriangle, FlaskConical, Zap } from "lucide-react";

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default async function UsagePage() {
  const user = await requirePageUser();
  const { t, locale } = await getT();
  const usage = await getUserMonthUsage(user.id);
  const numLocale = locale === "fa" ? "fa-IR" : "en-US";

  // Quota accounting (Phase 0, problem 5): only REAL AI tokens are billable —
  // mock tokens are shown separately below and never count against the quota.
  const pct = usage.quota > 0 ? Math.round((usage.realTokens / usage.quota) * 100) : 0;
  const overQuota = usage.realTokens > usage.quota;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{t("usage.title")}</h1>
        <p className="mt-1.5 text-sm text-slate-400">{t("usage.sub")}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Total + quota */}
        <div className="rounded-2xl border border-line bg-surface/60 p-6">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <Zap className="h-3.5 w-3.5" /> {t("usage.total")}
          </div>
          <p className="mt-3 text-3xl font-extrabold text-white">
            {formatNumber(usage.realTokens, numLocale)}
            <span className="ms-2 text-sm font-medium text-slate-500">
              {t("usage.of")} {formatNumber(usage.quota, numLocale)}
            </span>
          </p>
          <Progress value={pct} className="mt-4" />
          <p className={`mt-2 text-xs ${overQuota ? "text-amber-300" : "text-slate-500"}`}>
            {pct}% {t("usage.quotaLeft")} · {usage.planName}
          </p>
          {/* Soft-overdraft transparency: real tokens spent while already
              past the quota (the admin-configured grace kept work running). */}
          {usage.overdraftTokens > 0 ? (
            <div className="mt-4 rounded-xl border border-sky-400/25 bg-sky-500/[0.05] p-3">
              <p className="text-xs leading-relaxed text-sky-200/90">
                {t("usage.overdraft")}{" "}
                <span className="font-semibold text-sky-200">
                  {formatNumber(usage.overdraftTokens, numLocale)}
                </span>
                {" · "}
                {t("usage.overdraftCalls").replace("{n}", formatNumber(usage.overdraftCalls, numLocale))}
              </p>
            </div>
          ) : null}
          {/* Mock transparency (Phase 0): show the demo/real split whenever
              any mock tokens were recorded this month. */}
          {usage.mockTokens > 0 ? (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-500/[0.05] p-3">
              <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <p className="text-xs leading-relaxed text-amber-200/90">
                {t("usage.mockSplit")}
                {" "}
                <span className="font-semibold text-amber-200">
                  {formatNumber(usage.mockTokens, numLocale)}
                </span>
                {usage.totalTokens > 0
                  ? ` · ${Math.round((usage.mockTokens / usage.totalTokens) * 100)}%`
                  : null}
                {" · "}
                {t("usage.realTokens")}: {formatNumber(usage.realTokens, numLocale)}
                {" · "}
                {t("usage.mockFree")}
              </p>
            </div>
          ) : null}
        </div>

        {/* Overage notice */}
        <div
          className={`rounded-2xl border p-6 ${
            overQuota
              ? "border-amber-400/30 bg-amber-500/[0.06]"
              : "border-line bg-surface/60"
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className={`mt-0.5 h-5 w-5 shrink-0 ${overQuota ? "text-amber-300" : "text-slate-500"}`} />
            <div>
              <h2 className="text-sm font-semibold text-white">{t("usage.title")}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{t("usage.overage")}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Breakdown */}
      <div className="rounded-2xl border border-line bg-surface/60">
        <h2 className="border-b border-line px-5 py-4 text-sm font-semibold text-white">
          {t("usage.byPurpose")}
        </h2>
        {usage.byPurpose.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">{t("usage.noData")}</p>
        ) : (
          <ul className="divide-y divide-line/60">
            {usage.byPurpose.map((row) => {
              const rowPct = usage.totalTokens > 0 ? Math.round((row.tokens / usage.totalTokens) * 100) : 0;
              return (
                <li key={row.purpose} className="px-5 py-4">
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="font-medium text-white">{capitalize(row.purpose)}</span>
                    <span className="text-slate-400">
                      {formatNumber(row.tokens, numLocale)} · {rowPct}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full bg-accent-2/70" style={{ width: `${rowPct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
