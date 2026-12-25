// Phase 4 (roadmap risk: "سوءاستفاده از هاست عمومی"): the admin abuse queue.
// Reports arrive from the public report form (/api/report); admins triage:
// "unpublish" resolves the reported site from its URL and takes it offline,
// "dismiss" closes the report. Listed newest-first, OPEN first by design.

import { db } from "@/lib/db";
import { AdminReports, type ReportRowUI } from "@/components/admin-reports";

export default async function AdminReportsPage() {
  const rows = await db.abuseReport.findMany({ orderBy: { createdAt: "desc" }, take: 200 });

  const reports: ReportRowUI[] = rows.map((r) => ({
    id: r.id,
    url: r.url,
    email: r.email,
    details: r.details,
    status: r.status,
    action: r.action,
    createdAt: r.createdAt.toISOString(),
  }));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Abuse reports</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Public reports about published sites. &quot;Unpublish&quot; takes the reported
          site offline immediately (the owner keeps it in their dashboard);
          &quot;Dismiss&quot; closes the report without action.
        </p>
      </div>
      <AdminReports reports={reports} />
    </div>
  );
}
