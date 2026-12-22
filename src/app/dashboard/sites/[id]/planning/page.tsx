import { notFound } from "next/navigation";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getSiteForOwnerOrAdmin } from "@/modules/builder/site-service";
import { PlanProgress } from "@/components/plan-progress";
import { db } from "@/lib/db";

/**
 * Live plan-generation progress. Watches the latest PLAN job; DONE jobs bounce
 * straight to the plan page so a reload never shows a stale spinner.
 */
export default async function PlanningPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const locale = (await getT()).locale;

  const site = await getSiteForOwnerOrAdmin(id, user);
  if (!site) notFound();

  const job = await db.buildJob.findFirst({
    where: { siteId: site.id, type: "PLAN" },
    orderBy: { createdAt: "desc" },
  });
  if (job?.status === "DONE" && site.specJson) redirect(`/dashboard/sites/${site.id}/plan`);

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
      <PlanProgress
        siteId={site.id}
        locale={locale}
        planPath={`/dashboard/sites/${site.id}/plan`}
        cancelShellPath="/dashboard/new"
        hasSpec={Boolean(site.specJson)}
      />
    </div>
  );
}
