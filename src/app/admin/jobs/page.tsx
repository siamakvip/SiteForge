import { db } from "@/lib/db";
import { requirePageAdmin } from "@/lib/auth";
import { AutoRefresh } from "@/components/auto-refresh";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AdminJobsPage() {
  await requirePageAdmin();

  const jobs = await db.buildJob.findMany({
    include: { site: { select: { name: true, ownerId: true, slug: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AutoRefresh seconds={5} />
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Build jobs</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          In-process job runner — auto-refreshes every 5 seconds.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface/60">
        <div className="scroll-slim overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5 text-start font-medium">Site</th>
                <th className="px-5 py-3.5 text-start font-medium">Type</th>
                <th className="px-5 py-3.5 text-start font-medium">Status</th>
                <th className="px-5 py-3.5 text-start font-medium">Phases</th>
                <th className="px-5 py-3.5 text-start font-medium">Created</th>
                <th className="px-5 py-3.5 text-start font-medium">Duration</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => {
                // jsonb — arrives parsed.
                const phases = Array.isArray(job.phasesJson)
                  ? (job.phasesJson as { key: string; label: string; status: string }[])
                  : [];
                const durationMs = job.updatedAt.getTime() - job.createdAt.getTime();
                const doneCount = phases.filter((p) => p.status === "DONE").length;
                return (
                  <tr key={job.id} className="border-b border-line/60 last:border-0 hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-medium text-white">
                      {job.site.name}
                      <span className="ms-2 text-xs font-normal text-slate-500">/preview/{job.site.ownerId}/{job.site.slug}</span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">{job.type}</td>
                    <td className="px-5 py-3.5">
                      <Badge tone={job.status === "DONE" ? "READY" : job.status === "FAILED" ? "FAILED" : "BUILDING"}>{job.status}</Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full btn-grad"
                            style={{ width: `${phases.length ? (doneCount / phases.length) * 100 : 0}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-400">{doneCount}/{phases.length}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">{job.createdAt.toLocaleTimeString("en-US")}</td>
                    <td className="px-5 py-3.5 text-slate-400">{(durationMs / 1000).toFixed(1)}s</td>
                  </tr>
                );
              })}
              {jobs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                    No build jobs yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
