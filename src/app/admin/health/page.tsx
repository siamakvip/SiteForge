import { db } from "@/lib/db";
import { requirePageAdmin } from "@/lib/auth";
import { runHealthChecks } from "@/modules/analytics/health";
import { getAiStatus } from "@/modules/ai-gateway/status";
import { AiStatusCard } from "@/components/ai-status";

const dotColor: Record<string, string> = {
  ok: "bg-emerald-400",
  warn: "bg-amber-400",
  fail: "bg-red-400",
};

export default async function AdminHealthPage() {
  await requirePageAdmin();

  const [checks, aiStatus, users, sites, showcases, payments, aiCalls, buildJobs] = await Promise.all([
    runHealthChecks(),
    getAiStatus(),
    db.user.count(),
    db.site.count(),
    db.showcase.count(),
    db.payment.count(),
    db.aiCall.count(),
    db.buildJob.count(),
  ]);

  const counts = [
    { label: "Users", value: users },
    { label: "Sites", value: sites },
    { label: "Showcase entries", value: showcases },
    { label: "Payments", value: payments },
    { label: "AI calls", value: aiCalls },
    { label: "Build jobs", value: buildJobs },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Health</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Live status of platform dependencies.
        </p>
      </div>

      <AiStatusCard status={aiStatus} />

      <div className="space-y-3">
        {checks.map((c) => (
          <div
            key={c.key}
            className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface/60 px-5 py-4"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium text-white">{c.label}</p>
              <p className="mt-0.5 truncate text-xs text-slate-400">{c.detail}</p>
            </div>
            <span
              aria-label={c.status}
              className={`h-3 w-3 shrink-0 rounded-full ${dotColor[c.status]} ${
                c.status !== "ok" ? "animate-pulse-dot" : ""
              }`}
            />
          </div>
        ))}
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-white">Counts summary</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {counts.map((c) => (
            <div key={c.label} className="rounded-2xl border border-line bg-surface/60 p-4">
              <p className="text-xs text-slate-400">{c.label}</p>
              <p className="mt-1.5 text-xl font-extrabold text-white">
                {c.value.toLocaleString("en-US")}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
