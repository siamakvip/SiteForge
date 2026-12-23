// In-process PLAN pipeline (sibling of runner.ts). Creates a BuildJob of type
// "PLAN" and returns immediately; the actual work is fire-and-forget, same
// pattern as the build pipeline.
//
// Lifecycle:
// - enqueuePlanJob() → job QUEUED, site → PLANNING, returns at once.
// - Phase honesty (roadmap Phase 1, problem 6): every phase now performs its
//   real work — no decorative sleeps. "analyze" validates the intake,
//   "structure" resolves the confirmed page list, "content" runs the actual
//   gatewayPlan() call (may take a while on a real model — fine, the phase
//   stays RUNNING until it returns), "finalize" repairs page coverage and
//   commits the version.
// - Success: spec committed as a SiteVersion (BUILD for the first plan draft,
//   REBUILD for a regeneration that replaces an existing spec — the previous
//   state stays recoverable in the ledger, scenario S3), status stays PLANNING.
// - Failure: job FAILED with a classified error code in resultJson and the
//   site kept for retry: shell sites (no spec yet) are marked FAILED, sites
//   that already had a spec are restored to their previous status (e.g. READY)
//   so they never lose existing content.

import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import type { BuildPhase } from "@/modules/ai-gateway/config";
import { gatewayPlan, QuotaExceededError } from "@/modules/ai-gateway";
import { AiOutputInvalidError } from "@/modules/ai-gateway/errors";
import type { Intake } from "@/modules/ai-gateway/mock/generate-site-spec";
import { sanitizeSpec } from "@/modules/ai-gateway/spec";
import { commitSpec } from "@/modules/builder/versioning";
import { validateAndRepairCoverage } from "@/modules/builder/coverage";

export const PLAN_PHASES: { key: string; label: string }[] = [
  { key: "analyze", label: "Analyzing your requirements" },
  { key: "structure", label: "Designing the site structure" },
  { key: "content", label: "Drafting content and copy" },
  { key: "finalize", label: "Finalizing your plan" },
];

/** Machine-readable failure codes stored in resultJson.error. */
export type PlanJobErrorCode = "QUOTA_EXCEEDED" | "AI_OUTPUT_INVALID" | "PAGES_COVERAGE_FAILED" | "GENERIC";

// Jsonb columns arrive already parsed — just validate the shape.
function readPhases(job: { phasesJson: unknown }): BuildPhase[] {
  return Array.isArray(job.phasesJson) && job.phasesJson.length > 0
    ? (job.phasesJson as BuildPhase[])
    : PLAN_PHASES.map((p) => ({ ...p, status: "PENDING" as const }));
}

async function setPhase(jobId: string, index: number, status: BuildPhase["status"]) {
  const job = await db.buildJob.findUnique({ where: { id: jobId } });
  if (!job) return;
  const phases = readPhases(job);
  if (phases[index]) phases[index].status = status;
  await db.buildJob.update({
    where: { id: jobId },
    data: { phasesJson: phases, status: status === "RUNNING" ? "RUNNING" : job.status },
  });
}

/**
 * Create a PLAN BuildJob and start it asynchronously. Throws PLAN_IN_PROGRESS
 * when another job for the same site is still queued/running.
 */
export async function enqueuePlanJob(siteId: string, userId: string): Promise<{ id: string }> {
  const running = await db.buildJob.count({
    where: { siteId, status: { in: ["QUEUED", "RUNNING"] } },
  });
  if (running > 0) throw new Error("PLAN_IN_PROGRESS");

  const site = await db.site.findUnique({ where: { id: siteId } });
  if (!site) throw new Error("SITE_NOT_FOUND");

  const job = await db.buildJob.create({
    data: {
      siteId,
      type: "PLAN",
      status: "QUEUED",
      phasesJson: PLAN_PHASES.map((p) => ({ ...p, status: "PENDING" })),
      logJson: [],
    },
  });

  await db.site.update({ where: { id: siteId }, data: { status: "PLANNING" } });

  const previousStatus = site.status;
  const hadSpec = Boolean(site.specJson);

  // Fire-and-forget — must not block the HTTP request.
  void runPlanJob(job.id, siteId, userId, { previousStatus, hadSpec }).catch(async (e) => {
    await failPlanJob(job.id, siteId, "GENERIC", e instanceof Error ? e.message : "Unknown planning error", { previousStatus, hadSpec });
  });

  return { id: job.id };
}

async function failPlanJob(
  jobId: string,
  siteId: string,
  code: PlanJobErrorCode,
  message: string,
  ctx: { previousStatus: string; hadSpec: boolean }
) {
  console.error(`[plan-runner] job ${jobId} failed (${code}): ${message}`);
  await db.buildJob
    .update({
      where: { id: jobId },
      data: { status: "FAILED", resultJson: { error: code, message } },
    })
    .catch(() => undefined);
  // Keep the site retryable: shells become FAILED (visible in the sites list,
  // retry lives on /planning); sites that already have a spec keep their old
  // status so regenerated plans never destroy existing content.
  if (ctx.hadSpec) {
    await db.site.update({ where: { id: siteId }, data: { status: ctx.previousStatus as Prisma.SiteUpdateInput["status"] } }).catch(() => undefined);
  } else {
    await db.site.update({ where: { id: siteId }, data: { status: "FAILED" } }).catch(() => undefined);
  }
}

function parseIntake(value: unknown): Intake | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const parsed = value as Partial<Intake>;
  if (typeof parsed.siteName !== "string" || !Array.isArray(parsed.pages) || parsed.pages.length === 0) return null;
  return parsed as Intake;
}

async function loadShowcaseSpec(slug: unknown): Promise<unknown> {
  if (typeof slug !== "string" || !slug) return undefined;
  // specJson is jsonb — the parsed sample spec comes straight off the row.
  const row = await db.showcase.findUnique({ where: { slug } });
  return row?.specJson ?? undefined;
}

async function runPlanJob(
  jobId: string,
  siteId: string,
  userId: string,
  ctx: { previousStatus: string; hadSpec: boolean }
) {
  const startedAt = Date.now();
  try {
    const site = await db.site.findUnique({ where: { id: siteId } });
    if (!site) throw new Error("SITE_NOT_FOUND");

    // Phase 1: analyze — REAL work: intake validation + style-reference load.
    await setPhase(jobId, 0, "RUNNING");
    const intake = parseIntake(site.intakeJson);
    if (!intake) throw new Error("INVALID_INTAKE");
    const showcaseSpec = await loadShowcaseSpec(intake.showcaseSlug);
    await setPhase(jobId, 0, "DONE");

    // Phase 2: structure — REAL work: resolve the confirmed page list the
    // output will be held against (S1 coverage contract).
    await setPhase(jobId, 1, "RUNNING");
    const confirmedPages = intake.pages.length > 0 ? intake.pages : ["home"];
    await setPhase(jobId, 1, "DONE");

    // Phase 3: content — the actual AI gateway call (real API may be slow here).
    await setPhase(jobId, 2, "RUNNING");
    const rawSpec = await gatewayPlan(userId, siteId, intake, showcaseSpec);
    await setPhase(jobId, 2, "DONE");

    // Phase 4: finalize — REAL work: coverage repair (S1: every confirmed page
    // exists with a dedicated route + nav entry + SEO meta) and version commit.
    await setPhase(jobId, 3, "RUNNING");
    const coverage = validateAndRepairCoverage(intake, rawSpec);
    const spec = sanitizeSpec(coverage.spec) ?? rawSpec;
    // Commit the plan draft as a version; a regeneration over an existing spec
    // is a REBUILD, so the replaced state stays recoverable (S3).
    await commitSpec(siteId, spec, ctx.hadSpec ? "REBUILD" : "BUILD", {
      label: ctx.hadSpec ? "plan regen" : "plan",
      buildJobId: jobId,
      also: { status: "PLANNING", intakeJson: intake as unknown as Prisma.InputJsonValue },
    });
    await setPhase(jobId, 3, "DONE");

    const pageSections = spec.pages.reduce((acc, p) => acc + p.sections.length, 0);
    await db.buildJob.update({
      where: { id: jobId },
      data: {
        status: "DONE",
        resultJson: {
          pages: spec.pages.length,
          confirmedPages: confirmedPages.length,
          sections: pageSections,
          contentTypes: spec.contentTypes?.length ?? 0,
          // S1 transparency: pages the plan missed and were rebuilt locally.
          coverageRepaired: coverage.repaired,
          regenerated: ctx.hadSpec,
          durationMs: Date.now() - startedAt,
        },
      },
    });
    // Site stays PLANNING — the spec is ready for review at /plan.
  } catch (e) {
    let code: PlanJobErrorCode = "GENERIC";
    let message = e instanceof Error ? e.message : "Unknown planning error";
    if (e instanceof QuotaExceededError) {
      code = "QUOTA_EXCEEDED";
    } else if (e instanceof AiOutputInvalidError) {
      code = "AI_OUTPUT_INVALID";
      message = e.message;
    } else if (message === "PAGES_COVERAGE_FAILED") {
      code = "PAGES_COVERAGE_FAILED";
    }
    await failPlanJob(jobId, siteId, code, message, ctx);
  }
}
