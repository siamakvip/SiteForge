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
import { log } from "@/lib/logger";
import type { Prisma, BuildJob as BuildJobRow } from "@/generated/prisma/client";
import type { BuildPhase } from "@/modules/ai-gateway/config";
import { gatewayPlan, QuotaExceededError } from "@/modules/ai-gateway";
import { AiOutputInvalidError, AiProviderFailedError } from "@/modules/ai-gateway/errors";
import type { Intake } from "@/modules/ai-gateway/mock/generate-site-spec";
import { sanitizeSpec } from "@/modules/ai-gateway/spec";
import { deriveBlueprint, sanitizeBlueprint } from "@/modules/ai-gateway/blueprint";
import {
  dealGuidance,
  fingerprintOfBlueprint,
  fingerprintOfSpec,
  type RecentDesignFingerprint,
} from "@/modules/ai-gateway/variety";
import { commitSpec } from "@/modules/builder/versioning";
import { validateAndRepairCoverage } from "@/modules/builder/coverage";
import { readUpload } from "@/modules/builder/uploads";
import { registerJobExecutor, withSiteLock } from "@/modules/jobs/queue";

export const PLAN_PHASES: { key: string; label: string }[] = [
  { key: "analyze", label: "Analyzing your requirements" },
  { key: "structure", label: "Designing the site structure" },
  { key: "content", label: "Drafting content and copy" },
  { key: "finalize", label: "Finalizing your plan" },
];

/** Machine-readable failure codes stored in resultJson.error. */
export type PlanJobErrorCode = "QUOTA_EXCEEDED" | "AI_OUTPUT_INVALID" | "AI_PROVIDER_FAILED" | "PAGES_COVERAGE_FAILED" | "GENERIC";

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
 * Transactionally enqueue a PLAN job (Phase 3 queue). The restore context
 * (previous site status + whether a spec existed) is snapshotted INTO the job
 * row at enqueue time — after a worker restart the fail path still knows what
 * to restore, even though the site status has since changed to PLANNING.
 * Throws PLAN_IN_PROGRESS / SITE_NOT_FOUND.
 */
export async function enqueuePlanJob(siteId: string, _userId: string): Promise<{ id: string }> {
  const site = await db.site.findUnique({ where: { id: siteId } });
  if (!site) throw new Error("SITE_NOT_FOUND");
  // Management essentials: a soft-deleted site can never re-enter planning.
  if (site.status === "DELETED") throw new Error("SITE_DELETED");
  const ctx = { previousStatus: site.status, hadSpec: Boolean(site.specJson) };

  return withSiteLock(siteId, async (tx) => {
    const running = await tx.buildJob.count({
      where: { siteId, status: { in: ["QUEUED", "RUNNING"] } },
    });
    if (running > 0) throw new Error("PLAN_IN_PROGRESS");

    const job = await tx.buildJob.create({
      data: {
        siteId,
        type: "PLAN",
        status: "QUEUED",
        phasesJson: PLAN_PHASES.map((p) => ({ ...p, status: "PENDING" })),
        logJson: [],
        resultJson: { ctx },
      },
    });

    await tx.site.update({ where: { id: siteId }, data: { status: "PLANNING" } });
    return { id: job.id };
  });
}

// Phase 3: PLAN jobs are executed by the queue worker. Classification of the
// terminal error lives in the fail handler (deterministic plan failures are
// never retried — see jobs/policy.ts).
registerJobExecutor("PLAN", {
  execute: (job) => executePlanJob(job),
  fail: (job, e) => {
    let code: PlanJobErrorCode = "GENERIC";
    let message = e instanceof Error ? e.message : "Unknown planning error";
    if (e instanceof QuotaExceededError) {
      code = "QUOTA_EXCEEDED";
    } else if (e instanceof AiProviderFailedError) {
      // Provider configured but the call failed (5xx/timeout) while the mock
      // kill-switch is on — keep the provider's own hint in the message.
      code = "AI_PROVIDER_FAILED";
      message = e.message;
    } else if (e instanceof AiOutputInvalidError) {
      code = "AI_OUTPUT_INVALID";
      message = e.message;
    } else if (message === "PAGES_COVERAGE_FAILED") {
      code = "PAGES_COVERAGE_FAILED";
    }
    return failPlanJob(job, code, message);
  },
});

/**
 * Extract text from the site's uploaded txt/md reference files so the planner
 * can actually use the user's material (production incident 2026-12-23: files
 * were attached to the site row but their content never reached the model —
 * "file as content" was cosmetic only). PDFs are NOT extracted (no parser in
 * the dependency budget) — they still attach, but contribute no text.
 * Caps: first 3 text files, 6000 chars each, 18000 total — keeps the plan
 * prompt within a sane input budget alongside the intake JSON.
 */
const REFERENCE_MAX_FILES = 3;
const REFERENCE_MAX_CHARS_PER_FILE = 6000;
const REFERENCE_MAX_CHARS_TOTAL = 18000;

export async function loadReferenceText(siteId: string, ownerId: string): Promise<string | null> {
  const rows = await db.upload.findMany({
    where: { siteId, mime: { in: ["text/plain", "text/markdown"] } },
    orderBy: { createdAt: "asc" },
    take: REFERENCE_MAX_FILES,
  });
  if (rows.length === 0) return null;
  const parts: string[] = [];
  let total = 0;
  for (const row of rows) {
    const file = await readUpload(row.id, { id: ownerId, role: "USER" });
    if (!file) continue;
    const text = file.bytes.toString("utf8").trim();
    if (!text) continue;
    const slice = text.slice(0, REFERENCE_MAX_CHARS_PER_FILE);
    parts.push(`--- ${row.filename} ---\n${slice}${text.length > slice.length ? " …[truncated]" : ""}`);
    total += slice.length;
    if (total >= REFERENCE_MAX_CHARS_TOTAL) break;
  }
  return parts.length > 0 ? parts.join("\n\n") : null;
}

/**
 * VARIETY DEAL input (visual-quality layer): fingerprints the owner's recent
 * sites so the planner can differ from them on the design axes. Deterministic
 * and bounded (last 5 non-deleted sites); any failure plans without it.
 */
async function buildVarietyBlock(ownerId: string, excludeSiteId: string): Promise<string | null> {
  const rows = await db.site.findMany({
    where: { ownerId, status: { not: "DELETED" }, id: { not: excludeSiteId } },
    orderBy: { updatedAt: "desc" },
    take: 5,
    select: { blueprintJson: true, specJson: true },
  });
  const prints: RecentDesignFingerprint[] = [];
  for (const row of rows) {
    const bp = sanitizeBlueprint(row.blueprintJson);
    if (bp) {
      prints.push(fingerprintOfBlueprint(bp));
      continue;
    }
    const fp = fingerprintOfSpec(row.specJson);
    if (fp) prints.push(fp);
  }
  return dealGuidance(prints);
}

async function failPlanJob(job: BuildJobRow, code: PlanJobErrorCode, message: string) {
  const jobId = job.id;
  const siteId = job.siteId;
  // Restore context snapshotted at ENQUEUE time (see enqueuePlanJob) — the
  // site row now says PLANNING, which is exactly what must NOT be restored.
  const result = (job.resultJson && typeof job.resultJson === "object" ? job.resultJson : {}) as Record<string, unknown>;
  const ctx = (result.ctx ?? {}) as { previousStatus?: string; hadSpec?: boolean };
  const previousStatus = ctx.previousStatus ?? "DRAFT";
  const hadSpec = Boolean(ctx.hadSpec);

  log.error("plan-runner", "job failed", { jobId, siteId, code, message });
  await db.buildJob
    .update({
      where: { id: jobId },
      data: { status: "FAILED", resultJson: { error: code, message } },
    })
    .catch(() => undefined);
  // Keep the site retryable: shells become FAILED (visible in the sites list,
  // retry lives on /planning); sites that already have a spec keep their old
  // status so regenerated plans never destroy existing content.
  // Management essentials: a soft-deleted site keeps DELETED regardless —
  // a late plan failure must not resurrect it in the owner's lists.
  const siteNow = await db.site.findUnique({ where: { id: siteId }, select: { status: true } }).catch(() => null);
  if (!siteNow || siteNow.status === "DELETED") return;
  if (hadSpec) {
    await db.site.update({ where: { id: siteId }, data: { status: previousStatus as Prisma.SiteUpdateInput["status"] } }).catch(() => undefined);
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

/**
 * Execute a claimed PLAN job. Thrown errors propagate to the queue, which
 * retries transport-level failures and hands deterministic ones to the
 * registered fail handler above.
 */
async function executePlanJob(job: BuildJobRow): Promise<void> {
  const jobId = job.id;
  const siteId = job.siteId;
  const startedAt = Date.now();
  // Restore context snapshotted at enqueue time (see enqueuePlanJob).
  const result = (job.resultJson && typeof job.resultJson === "object" ? job.resultJson : {}) as Record<string, unknown>;
  const ctx = (result.ctx ?? {}) as { previousStatus?: string; hadSpec?: boolean };
  const hadSpec = Boolean(ctx.hadSpec);

  const site = await db.site.findUnique({ where: { id: siteId } });
  if (!site) throw new Error("SITE_NOT_FOUND");
  // Ledger attribution follows the site owner.
  const userId = site.ownerId;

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
  // "File as content": uploaded txt/md text feeds the planner (null when the
  // user attached none — the prompt stays identical to the pre-upload shape).
  const referenceText = await loadReferenceText(siteId, userId).catch((e) => {
    log.warn("plan-runner", "reference text extraction failed — planning without it", {
      siteId,
      error: e instanceof Error ? e.message : String(e),
    });
    return null;
  });
  // VARIETY DEAL (visual-quality layer): the owner's recent design axes ride
  // into the plan prompt so consecutive builds diverge instead of converging
  // on the same token set. Bounded + fail-open (null → unchanged prompt).
  const varietyBlock = await buildVarietyBlock(userId, siteId).catch((e) => {
    log.warn("plan-runner", "variety deal failed — planning without it", {
      siteId,
      error: e instanceof Error ? e.message : String(e),
    });
    return null;
  });
  const rawPlan = await gatewayPlan(userId, siteId, intake, showcaseSpec, referenceText, job.id, varietyBlock);
  await setPhase(jobId, 2, "DONE");

  // Phase 4: finalize — REAL work: coverage repair (S1: every confirmed page
  // exists with a dedicated route + nav entry + SEO meta), blueprint rebuild
  // (pages must match the REPAIRED spec, not the model's draft) and version
  // commit.
  await setPhase(jobId, 3, "RUNNING");
  const coverage = validateAndRepairCoverage(intake, rawPlan.spec);
  const spec = sanitizeSpec(coverage.spec) ?? rawPlan.spec;
  // Blueprint mirrors the final spec (coverage-repaired pages) but keeps the
  // model's free-creation extras (engine / brief / widgets).
  const blueprint = deriveBlueprint(spec, {
    engine: rawPlan.blueprint.engine,
    brief: rawPlan.blueprint.brief,
    widgets: rawPlan.blueprint.widgets,
  });
  // Management essentials: if the site was soft-deleted while the plan was in
  // flight, discard the result — no version commit, no status flip; the site
  // stays DELETED (admin-restorable).
  const siteNow = await db.site.findUnique({ where: { id: siteId }, select: { status: true } });
  if (siteNow?.status === "DELETED") {
    await db.buildJob.update({
      where: { id: jobId },
      data: {
        status: "DONE",
        resultJson: { discarded: "SITE_DELETED", durationMs: Date.now() - startedAt },
      },
    });
    return;
  }
  // Commit the plan draft as a version; a regeneration over an existing spec
  // is a REBUILD, so the replaced state stays recoverable (S3).
  await commitSpec(siteId, spec, hadSpec ? "REBUILD" : "BUILD", {
    label: hadSpec ? "plan regen" : "plan",
    buildJobId: jobId,
    blueprint,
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
        // ENGINE-PIVOT P1: engine choice + widget refs are now part of every
        // plan (visible on the plan page, consumed by the build from P2 on).
        engine: blueprint.engine,
        widgets: blueprint.widgets.length,
        // S1 transparency: pages the plan missed and were rebuilt locally.
        coverageRepaired: coverage.repaired,
        regenerated: hadSpec,
        durationMs: Date.now() - startedAt,
      },
    },
  });
  // Site stays PLANNING — the spec is ready for review at /plan.
}
