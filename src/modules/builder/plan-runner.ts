// In-process PLAN pipeline (sibling of runner.ts). Creates a BuildJob of type
// "PLAN" and returns immediately; the actual work is fire-and-forget, same
// pattern as the build pipeline.
//
// Lifecycle:
// - enqueuePlanJob() → job QUEUED, site → PLANNING, returns at once.
// - Each phase flips RUNNING → DONE with 0.8–1.2s mock pacing; the real
//   gatewayPlan() call happens inside the "content" phase (with a real AI
//   configured it may take longer — that is fine, the phase just stays
//   RUNNING until it returns).
// - Success: spec stored on the site (status stays PLANNING), job DONE.
// - Failure: job FAILED with a classified error code in resultJson and the
//   site kept for retry: shell sites (no spec yet) are marked FAILED, sites
//   that already had a spec (plan regeneration) are restored to their
//   previous status (e.g. READY) so they never lose existing content.

import { db } from "@/lib/db";
import type { BuildPhase } from "@/modules/ai-gateway/config";
import { gatewayPlan, QuotaExceededError } from "@/modules/ai-gateway";
import { AiOutputInvalidError } from "@/modules/ai-gateway/errors";
import type { Intake } from "@/modules/ai-gateway/mock/generate-site-spec";
import { sanitizeSpec } from "@/modules/ai-gateway/spec";

export const PLAN_PHASES: { key: string; label: string }[] = [
  { key: "analyze", label: "Analyzing your requirements" },
  { key: "structure", label: "Designing the site structure" },
  { key: "content", label: "Drafting content and copy" },
  { key: "finalize", label: "Finalizing your plan" },
];

/** Machine-readable failure codes stored in resultJson.error. */
export type PlanJobErrorCode = "QUOTA_EXCEEDED" | "AI_OUTPUT_INVALID" | "GENERIC";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const pacing = () => 800 + Math.round(Math.random() * 400); // 0.8–1.2s

function readPhases(job: { phasesJson: string }): BuildPhase[] {
  try {
    return JSON.parse(job.phasesJson) as BuildPhase[];
  } catch {
    return PLAN_PHASES.map((p) => ({ ...p, status: "PENDING" as const }));
  }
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
      phasesJson: JSON.stringify(PLAN_PHASES.map((p) => ({ ...p, status: "PENDING" }))),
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
      data: { status: "FAILED", resultJson: JSON.stringify({ error: code, message }) },
    })
    .catch(() => undefined);
  // Keep the site retryable: shells become FAILED (visible in the sites list,
  // retry lives on /planning); sites that already have a spec keep their old
  // status so regenerated plans never destroy existing content.
  if (ctx.hadSpec) {
    await db.site.update({ where: { id: siteId }, data: { status: ctx.previousStatus } }).catch(() => undefined);
  } else {
    await db.site.update({ where: { id: siteId }, data: { status: "FAILED" } }).catch(() => undefined);
  }
}

function parseIntake(raw: string | null): Intake | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<Intake>;
    if (typeof parsed !== "object" || parsed === null) return null;
    if (typeof parsed.siteName !== "string" || !Array.isArray(parsed.pages) || parsed.pages.length === 0) return null;
    return parsed as Intake;
  } catch {
    return null;
  }
}

async function loadShowcaseSpec(slug: unknown): Promise<unknown> {
  if (typeof slug !== "string" || !slug) return undefined;
  const row = await db.showcase.findUnique({ where: { slug } });
  if (!row) return undefined;
  try {
    return JSON.parse(row.specJson);
  } catch {
    return undefined;
  }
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
    const intake = parseIntake(site.intakeJson);
    if (!intake) throw new Error("INVALID_INTAKE");
    const showcaseSpec = await loadShowcaseSpec(intake.showcaseSlug);

    const phases: BuildPhase[] = PLAN_PHASES.map((p) => ({ ...p, status: "PENDING" as const }));
    await db.buildJob.update({ where: { id: jobId }, data: { status: "RUNNING", phasesJson: JSON.stringify(phases) } });

    // Phase 1: analyze
    await setPhase(jobId, 0, "RUNNING");
    await sleep(pacing());
    await setPhase(jobId, 0, "DONE");

    // Phase 2: structure
    await setPhase(jobId, 1, "RUNNING");
    await sleep(pacing() + (intake.pages.length % 3) * 150);
    await setPhase(jobId, 1, "DONE");

    // Phase 3: content — the actual AI gateway call (real API may be slow here).
    await setPhase(jobId, 2, "RUNNING");
    const spec = await gatewayPlan(userId, siteId, intake, showcaseSpec);
    await db.site.update({
      where: { id: siteId },
      data: { status: "PLANNING", specJson: JSON.stringify(spec), intakeJson: JSON.stringify(intake) },
    });
    await sleep(300);
    await setPhase(jobId, 2, "DONE");

    // Phase 4: finalize
    await setPhase(jobId, 3, "RUNNING");
    await sleep(pacing());
    await setPhase(jobId, 3, "DONE");

    const pageSections = spec.pages.reduce((acc, p) => acc + p.sections.length, 0);
    await db.buildJob.update({
      where: { id: jobId },
      data: {
        status: "DONE",
        resultJson: JSON.stringify({
          pages: spec.pages.length,
          sections: pageSections,
          contentTypes: spec.contentTypes?.length ?? 0,
          regenerated: ctx.hadSpec,
          durationMs: Date.now() - startedAt,
        }),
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
    }
    await failPlanJob(jobId, siteId, code, message, ctx);
  }
}
