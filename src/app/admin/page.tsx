import { db } from "@/lib/db";
import { requirePageAdmin } from "@/lib/auth";
import { getAdminDailyUsage, getAdminMonthTokens } from "@/modules/analytics/usage";
import { TokenChart } from "@/components/token-chart";
import { addDays } from "@/lib/utils";
import { Folder, Users, Zap, Hammer } from "lucide-react";

export default async function AdminOverviewPage() {
  await requirePageAdmin();

  const now = new Date();
  const weekAgo = addDays(now, -7);

  const [users, sites, buildsWeek, tokensMonth, daily, queueDepth] = await Promise.all([
    db.user.count(),
    db.site.count(),
    db.buildJob.count({ where: { createdAt: { gte: weekAgo } } }),
    getAdminMonthTokens(),
    getAdminDailyUsage(14),
    db.buildJob.count({ where: { status: { in: ["QUEUED", "RUNNING"] } } }),
  ]);

  const stats = [
    { label: "Users", value: users.toLocaleString("en-US"), icon: Users },
    { label: "Sites", value: sites.toLocaleString("en-US"), icon: Folder },
    { label: "Builds this week", value: buildsWeek.toLocaleString("en-US"), icon: Hammer },
    { label: "Tokens this month", value: tokensMonth.toLocaleString("en-US"), icon: Zap },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Overview</h1>
        <p className="mt-1.5 text-sm text-slate-400">Platform-wide statistics at a glance.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-surface/60 p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <s.icon className="h-3.5 w-3.5" /> {s.label}
            </div>
            <p className="mt-3 text-2xl font-extrabold text-white">{s.value}</p>
          </div>
        ))}
      </div>

      <TokenChart data={daily} />

      <div className="rounded-2xl border border-line bg-surface/60 p-5">
        <h3 className="text-sm font-semibold text-white">Queue</h3>
        <p className="mt-2 text-sm text-slate-400">
          {queueDepth} build job(s) currently queued or running. Job orchestration ships in a
          later phase — jobs will run in-process.
        </p>
      </div>
    </div>
  );
}
