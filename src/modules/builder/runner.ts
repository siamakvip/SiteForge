// In-process build pipeline (no BullMQ/Redis — jobs run inside the server).
// enqueueBuild() creates the job and returns immediately; the actual work is
// fire-and-forget.
//
// Every job keeps a human-readable, timestamped log (logJson: [{ ts, phase,
// msg }]) surfaced on the build progress page as a collapsible "technical log"
// and attached to support tickets via the "Report a problem" button.
//
// Phase 0 (roadmap): JSON payload columns are native jsonb now — phases/log/
// result are written as arrays/objects, not strings. On completion the final
// (enriched) spec is committed as a SiteVersion via commitSpec() — previously
// the enriched output was dropped here, and rebuilds had no recoverable state
// (scenario S3).

import { db } from "@/lib/db";
import { log } from "@/lib/logger";
import type { BuildPhase } from "@/modules/ai-gateway/config";
import { gatewayBuildEnrich } from "@/modules/ai-gateway";
import { sanitizeSpec, type SiteSpec } from "@/modules/ai-gateway/spec";
import { sanitizeBlueprint } from "@/modules/ai-gateway/blueprint";
import { commitSpec } from "@/modules/builder/versioning";
import { runImagePipeline, type MediaStats } from "@/modules/media/pipeline";
import { stampBrandLogo } from "@/modules/builder/brand-assets";
import { registerJobExecutor, withSiteLock } from "@/modules/jobs/queue";
import { STATIC_BUILD_PHASES, executeStaticBuildJob } from "./static-runner";
import { REACT_BUILD_PHASES, executeReactBuildJob } from "./react-runner";
import type { BuildJob as BuildJobRow } from "@/generated/prisma/client";

export const BUILD_PHASES: { key: string; label: string }[] = [
  { key: "analyze", label: "Understanding requirements" },
  { key: "schema", label: "Generating site schema" },
  { key: "content", label: "Writing content" },
  // Phase 2 (S4): content-derived image slots — failure-safe, budget-capped.
  { key: "images", label: "Generating images" },
  { key: "assemble", label: "Assembling pages" },
];

/** ENGINE-PIVOT P2: static-engine sites run the agent-written-HTML pipeline. */
function isStaticEngine(rawBlueprint: unknown): boolean {
  const bp = sanitizeBlueprint(rawBlueprint);
  return bp?.engine === "static";
}

/** ENGINE-PIVOT P5: react-engine sites run the esbuild + SSR pipeline. */
function isReactEngine(rawBlueprint: unknown): boolean {
  const bp = sanitizeBlueprint(rawBlueprint);
  return bp?.engine === "react";
}

export type BuildLogEntry = { ts: string; phase: string; msg: string };

// Jsonb columns arrive already parsed — just validate the shape.
function readPhases(job: { phasesJson: unknown }): BuildPhase[] {
  return Array.isArray(job.phasesJson) && job.phasesJson.length > 0
    ? (job.phasesJson as BuildPhase[])
    : BUILD_PHASES.map((p) => ({ ...p, status: "PENDING" as const }));
}

function readLog(job: { logJson: unknown }): BuildLogEntry[] {
  return Array.isArray(job.logJson) ? (job.logJson as BuildLogEntry[]) : [];
}

function errorCode(e: unknown): string {
  if (e instanceof Error) {
    const maybeCode = (e as unknown as { code?: unknown }).code;
    if (typeof maybeCode === "string") return maybeCode;
    // Plain coded errors carry message === code (existing client contract).
    return e.message;
  }
  return String(e ?? "UNKNOWN");
}

/**
 * Transactionally enqueue a BUILD/REVISION job (Phase 3 queue). The guard,
 * the job row and the site status flip commit in ONE transaction guarded by a
 * per-site advisory lock — two concurrent requests can never both pass the
 * one-job-at-a-time check. Throws BUILD_IN_PROGRESS when another job for the
 * same site is still queued/running. Execution is picked up by the queue
 * worker (inline or external), never inline in the request.
 */
export async function enqueueBuild(
  siteId: string,
  _userId: string,
  type: "BUILD" | "REVISION" = "BUILD"
): Promise<{ id: string }> {
  return withSiteLock(siteId, async (tx) => {
    // Management essentials: a soft-deleted site can never be rebuilt.
    const site = await tx.site.findUnique({
      where: { id: siteId },
      select: { status: true, blueprintJson: true },
    });
    if (site?.status === "DELETED") throw new Error("SITE_DELETED");

    const running = await tx.buildJob.count({
      where: { siteId, status: { in: ["QUEUED", "RUNNING"] } },
    });
    if (running > 0) throw new Error("BUILD_IN_PROGRESS");

    // ENGINE-PIVOT P2/P5: the phase list reflects the engine the pipeline
    // will actually run, so the progress UI shows the real steps from the
    // start (static / react / legacy spec pipeline).
    const phases = isStaticEngine(site?.blueprintJson)
      ? STATIC_BUILD_PHASES
      : isReactEngine(site?.blueprintJson)
        ? REACT_BUILD_PHASES
        : BUILD_PHASES;
    const job = await tx.buildJob.create({
      data: {
        siteId,
        type,
        status: "QUEUED",
        phasesJson: phases.map((p) => ({ ...p, status: "PENDING" })),
        logJson: [
          { ts: new Date().toISOString(), phase: "queue", msg: "Build job queued" },
        ] satisfies BuildLogEntry[],
      },
    });

    await tx.site.update({ where: { id: siteId }, data: { status: "BUILDING" } });
    return { id: job.id };
  });
}

// Phase 3: BUILD and REVISION jobs are executed by the queue worker.
registerJobExecutor("BUILD", {
  execute: (job) => executeBuildJob(job),
  fail: (job, e) => failJob(job.id, job.siteId, e),
});
registerJobExecutor("REVISION", {
  execute: (job) => executeBuildJob(job),
  fail: (job, e) => failJob(job.id, job.siteId, e),
});

async function patchJob(jobId: string, phaseIndex: number | null, status: BuildPhase["status"], log?: BuildLogEntry) {
  const job = await db.buildJob.findUnique({ where: { id: jobId } });
  if (!job) return;
  const phases = readPhases(job);
  if (phaseIndex !== null && phases[phaseIndex]) phases[phaseIndex].status = status;
  const logEntries = readLog(job);
  if (log) logEntries.push(log);
  await db.buildJob.update({
    where: { id: jobId },
    data: {
      phasesJson: phases,
      logJson: logEntries.slice(-200),
      status: status === "RUNNING" ? "RUNNING" : job.status,
    },
  });
}

async function failJob(jobId: string, siteId: string, e: unknown) {
  const code = errorCode(e);
  const message = e instanceof Error && e.message !== code ? `${code}: ${e.message}` : code;
  log.error("build-runner", "job failed", { jobId, siteId, code, message });
  const job = await db.buildJob.findUnique({ where: { id: jobId } }).catch(() => null);
  const phases = job ? readPhases(job) : [];
  const logEntries = job ? readLog(job) : [];
  // The phase that was RUNNING when the failure happened is marked FAILED so
  // the UI shows exactly where the pipeline stopped (previously it stayed
  // "RUNNING" forever, which looked like a hang).
  const runningIndex = phases.findIndex((p) => p.status === "RUNNING");
  if (runningIndex >= 0) phases[runningIndex].status = "FAILED";
  logEntries.push({ ts: new Date().toISOString(), phase: runningIndex >= 0 ? phases[runningIndex].key : "pipeline", msg: `FAILED — ${message}` });

  await db.buildJob.update({
    where: { id: jobId },
    data: {
      status: "FAILED",
      phasesJson: phases,
      logJson: logEntries.slice(-200),
      resultJson: { error: message, code },
    },
  }).catch(() => undefined);
  // Management essentials: a soft-deleted site keeps its status — a late
  // failure from a job that was in flight must not overwrite DELETED.
  const failedSite = await db.site.findUnique({ where: { id: siteId }, select: { status: true } }).catch(() => null);
  if (failedSite && failedSite.status !== "DELETED") {
    await db.site.update({ where: { id: siteId }, data: { status: "FAILED" } }).catch(() => undefined);
  }
}

/**
 * Execute a claimed BUILD/REVISION job. Thrown errors propagate to the queue,
 * which decides retry (transport-level) vs terminal fail (handled by failJob
 * via the registered executor).
 */
async function executeBuildJob(job: BuildJobRow): Promise<void> {
  const jobId = job.id;
  const siteId = job.siteId;
  const startedAt = Date.now();
  const stamp = (phase: string, msg: string) =>
    ({ ts: new Date().toISOString(), phase, msg } satisfies BuildLogEntry);

  const site = await db.site.findUnique({ where: { id: siteId } });
  if (!site) throw new Error("Site not found");
  // ENGINE-PIVOT P2/P5: blueprint engines route to their own pipelines
  // (same job row, same ledger, same failure handling).
  const rawBlueprint = site.blueprintJson;
  if (isStaticEngine(rawBlueprint)) {
    await executeStaticBuildJob(job, rawBlueprint);
    return;
  }
  if (isReactEngine(rawBlueprint)) {
    await executeReactBuildJob(job, rawBlueprint);
    return;
  }
  // Ledger attribution follows the site owner (the enqueue caller is the
  // owner — required by the routes' guards).
  const userId = site.ownerId;
  let spec = sanitizeSpec(site.specJson);
  if (!spec) throw new Error("SITE_HAS_NO_SPEC");

  await db.buildJob.update({ where: { id: jobId }, data: { status: "RUNNING" } });
  const phases: BuildPhase[] = BUILD_PHASES.map((p) => ({ ...p, status: "PENDING" as const }));
  // in-memory log cache kept in sync with the job's logJson rows
  const logCache: BuildLogEntry[] = readLog(await db.buildJob.findUniqueOrThrow({ where: { id: jobId } }));

  logCache.push(stamp("pipeline", `Build started for site "${site.name}" (${site.slug})`));
  await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });

  // Phase 1: analyze — REAL work: spec presence + intake summary.
  phases[0].status = "RUNNING";
  logCache.push(stamp("analyze", `Analyzing spec: ${spec.pages.length} pages, ${spec.pages.reduce((a, p) => a + p.sections.length, 0)} sections`));
  await db.buildJob.update({
    where: { id: jobId },
    data: { phasesJson: phases, logJson: logCache.slice(-200) },
  });
  const pageNavCoverage = spec.nav.length >= spec.pages.length ? "complete" : `${spec.nav.length}/${spec.pages.length}`;
  logCache.push(stamp("analyze", `Navigation coverage: ${pageNavCoverage}`));
  phases[0].status = "DONE";
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases } });

  // Phase 2: schema — REAL work: validate / normalize spec (also surfaces
  // per-page SEO + design token stats, Phase 1 fields).
  phases[1].status = "RUNNING";
  logCache.push(stamp("schema", `Validating site spec (${spec.pages.length} pages)`));
  await db.buildJob.update({
    where: { id: jobId },
    data: { phasesJson: phases, logJson: logCache.slice(-200) },
  });
  spec = sanitizeSpec(spec) ?? spec;
  // Brand logo (brief step 4): materialize + stamp before the agent calls.
  await stampBrandLogo(siteId, userId, spec);
  const seoCount = spec.pages.filter((p) => p.seo?.title || p.seo?.description).length;
  logCache.push(stamp("schema", `Per-page SEO meta present on ${seoCount}/${spec.pages.length} pages`));
  phases[1].status = "DONE";
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases } });

  // Phase 3: content — enrich (real AI call when configured, ledger row always)
  phases[2].status = "RUNNING";
  logCache.push(stamp("content", "Enriching content (AI gateway)"));
  await db.buildJob.update({
    where: { id: jobId },
    data: { phasesJson: phases, logJson: logCache.slice(-200) },
  });
  const enrichStart = Date.now();
  const enrichment = await gatewayBuildEnrich(userId, siteId, spec, jobId);
  spec = enrichment.spec;
  const enrichStats = enrichment.stats;
  const enrichMs = Date.now() - enrichStart;
  // Phase 5 page-by-page agent: transparent per-page outcome in the build log.
  logCache.push(stamp("content", `Content enriched (page-by-page, ${enrichStats.pages} pages): ${enrichStats.enriched} enriched, ${enrichStats.failed} kept as-is — ${enrichMs} ms`));
  await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });
  phases[2].status = "DONE";
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases } });

  // Phase 4: images — content-aware slot filling (Phase 2, scenario S4).
  // runImagePipeline NEVER throws for slot-level problems (failed slots are
  // recorded and keep their gradient), so a broken image provider degrades
  // the build instead of failing it.
  phases[3].status = "RUNNING";
  logCache.push(stamp("images", "Filling image slots (content-aware selection)"));
  await db.buildJob.update({
    where: { id: jobId },
    data: { phasesJson: phases, logJson: logCache.slice(-200) },
  });
  const imagesStart = Date.now();
  const mediaStats: MediaStats = await runImagePipeline(siteId, spec, async (phase, msg) => {
    logCache.push(stamp(phase, msg));
    await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });
  });
  logCache.push(stamp("images", `Images finished in ${Date.now() - imagesStart} ms`));
  await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });
  phases[3].status = "DONE";
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases } });

  // Phase 5: assemble — REAL work: commit the final (enriched + image refs)
  // spec as a version. The pre-build state is already in the ledger, so
  // chat/content edits survive a rebuild via "restore to previous version"
  // (S3). First version on the site → BUILD.
  phases[4].status = "RUNNING";
  logCache.push(stamp("assemble", "Assembling pages and committing version"));
  await db.buildJob.update({
    where: { id: jobId },
    data: { phasesJson: phases, logJson: logCache.slice(-200) },
  });

  const existingVersions = await db.siteVersion.count({ where: { siteId } });
  // Management essentials: if the site was soft-deleted while this job was in
  // flight, its result is silently discarded — no version commit, no status
  // flip. The site stays DELETED (restorable by an admin).
  const siteNow = await db.site.findUnique({ where: { id: siteId }, select: { status: true } });
  if (siteNow?.status === "DELETED") {
    logCache.push(stamp("pipeline", "Site was deleted during the build — result discarded"));
    await db.buildJob.update({
      where: { id: jobId },
      data: {
        status: "DONE",
        phasesJson: phases,
        logJson: logCache.slice(-200),
        resultJson: { discarded: "SITE_DELETED", durationMs: Date.now() - startedAt },
      },
    });
    return;
  }
  await commitSpec(siteId, spec, existingVersions > 0 ? "REBUILD" : "BUILD", {
    label: "build",
    buildJobId: jobId,
    also: { status: "READY" },
  });

  const pageSections = spec.pages.reduce((acc, p) => acc + p.sections.length, 0);
  logCache.push(stamp("pipeline", `Build completed: ${spec.pages.length} pages, ${pageSections} sections`));
  await db.buildJob.update({
    where: { id: jobId },
    data: {
      status: "DONE",
      phasesJson: phases,
      logJson: logCache.slice(-200),
      resultJson: {
        pages: spec.pages.length,
        sections: pageSections,
        contentTypes: spec.contentTypes?.length ?? 0,
        images: mediaStats,
        enrich: enrichStats,
        durationMs: Date.now() - startedAt,
      },
    },
  });
}
