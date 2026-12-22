// In-process build pipeline (no BullMQ/Redis — jobs run inside the server).
// enqueueBuild() creates the job and returns immediately; the actual work is
// fire-and-forget.

import { db } from "@/lib/db";
import type { BuildPhase } from "@/modules/ai-gateway/config";
import { gatewayBuildEnrich } from "@/modules/ai-gateway";
import { sanitizeSpec, type SiteSpec } from "@/modules/ai-gateway/spec";

export const BUILD_PHASES: { key: string; label: string }[] = [
  { key: "analyze", label: "Understanding requirements" },
  { key: "schema", label: "Generating site schema" },
  { key: "content", label: "Writing content" },
  { key: "assemble", label: "Assembling pages" },
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function readPhases(job: { phasesJson: string }): BuildPhase[] {
  try {
    return JSON.parse(job.phasesJson) as BuildPhase[];
  } catch {
    return BUILD_PHASES.map((p) => ({ ...p, status: "PENDING" as const }));
  }
}

/**
 * Create a BuildJob and start it asynchronously. Throws BUILD_IN_PROGRESS when
 * another job for the same site is still queued/running.
 */
export async function enqueueBuild(
  siteId: string,
  userId: string,
  type: "BUILD" | "REVISION" = "BUILD"
): Promise<{ id: string }> {
  const running = await db.buildJob.count({
    where: { siteId, status: { in: ["QUEUED", "RUNNING"] } },
  });
  if (running > 0) throw new Error("BUILD_IN_PROGRESS");

  const job = await db.buildJob.create({
    data: {
      siteId,
      type,
      status: "QUEUED",
      phasesJson: JSON.stringify(BUILD_PHASES.map((p) => ({ ...p, status: "PENDING" }))),
    },
  });

  await db.site.update({ where: { id: siteId }, data: { status: "BUILDING" } });

  // Fire-and-forget — must not block the HTTP request.
  void runJob(job.id, siteId, userId).catch(async (e) => {
    await failJob(job.id, siteId, e instanceof Error ? e.message : "Unknown build error");
  });

  return { id: job.id };
}

async function setPhase(jobId: string, index: number, status: BuildPhase["status"]) {
  const job = await db.buildJob.findUnique({ where: { id: jobId } });
  if (!job) return;
  const phases = readPhases(job);
  if (phases[index]) phases[index].status = status;
  await db.buildJob.update({
    where: { id: jobId },
    data: { phasesJson: JSON.stringify(phases), status: status === "RUNNING" ? "RUNNING" : job.status },
  });
}

async function failJob(jobId: string, siteId: string, message: string) {
  await db.buildJob.update({
    where: { id: jobId },
    data: {
      status: "FAILED",
      resultJson: JSON.stringify({ error: message }),
    },
  }).catch(() => undefined);
  await db.site.update({ where: { id: siteId }, data: { status: "FAILED" } }).catch(() => undefined);
}

async function runJob(jobId: string, siteId: string, userId: string) {
  const startedAt = Date.now();
  try {
    const site = await db.site.findUnique({ where: { id: siteId } });
    if (!site) throw new Error("Site not found");
    let spec = sanitizeSpec(JSON.parse(site.specJson ?? "null"));
    if (!spec) throw new Error("Site has no valid spec (generate a plan first)");

    await db.buildJob.update({ where: { id: jobId }, data: { status: "RUNNING" } });
    const phases: BuildPhase[] = BUILD_PHASES.map((p) => ({ ...p, status: "PENDING" as const }));

    // Phase 1: analyze
    phases[0].status = "RUNNING";
    await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: JSON.stringify(phases) } });
    await sleep(1200 + (spec.pages.length % 3) * 300);
    phases[0].status = "DONE";
    await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: JSON.stringify(phases) } });

    // Phase 2: schema — validate / normalize spec
    phases[1].status = "RUNNING";
    await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: JSON.stringify(phases) } });
    spec = sanitizeSpec(spec) ?? spec;
    await sleep(1300);
    phases[1].status = "DONE";
    await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: JSON.stringify(phases) } });

    // Phase 3: content — enrich (real AI call when configured, ledger row always)
    phases[2].status = "RUNNING";
    await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: JSON.stringify(phases) } });
    spec = await gatewayBuildEnrich(userId, siteId, spec);
    await sleep(800);
    phases[2].status = "DONE";
    await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: JSON.stringify(phases) } });

    // Phase 4: assemble
    phases[3].status = "RUNNING";
    await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: JSON.stringify(phases) } });
    await sleep(1100);
    phases[3].status = "DONE";
    await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: JSON.stringify(phases) } });

    const pageSections = spec.pages.reduce((acc, p) => acc + p.sections.length, 0);
    await db.buildJob.update({
      where: { id: jobId },
      data: {
        status: "DONE",
        resultJson: JSON.stringify({
          pages: spec.pages.length,
          sections: pageSections,
          contentTypes: spec.contentTypes?.length ?? 0,
          durationMs: Date.now() - startedAt,
        }),
      },
    });
    await db.site.update({ where: { id: siteId }, data: { status: "READY" } });
  } catch (e) {
    await failJob(jobId, siteId, e instanceof Error ? e.message : "Unknown build error");
  }
}
