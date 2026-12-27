// Site module service — wizard/plan/build/chat/content operations over sites.
// Route handlers stay thin; everything DB-touching lives here.

import { Prisma, type Site } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import {
  gatewayPlan,
  gatewayRevision,
  gatewayExtend,
} from "@/modules/ai-gateway";
import type { Intake } from "@/modules/ai-gateway/mock/generate-site-spec";
import { applyOps, type ApplyOpsReport } from "@/modules/builder/diff";
import { commitSpec } from "@/modules/builder/versioning";
import { runImagePipeline } from "@/modules/media/pipeline";
import { sanitizeSpec, safeSlug, type SiteSpec, type SiteSpecContentType, type ChangePlanOp, type ChangePlanDiff } from "@/modules/ai-gateway/spec";
import { sanitizeBlueprint } from "@/modules/ai-gateway/blueprint";
import type { RevisionEditorContext } from "@/modules/editor/refs";
import { assertJobStartAllowed } from "@/modules/ai-gateway/quota";
import { getEffectiveLimits } from "@/modules/billing/billing-service";
import { ensureBrandLogoAsset } from "@/modules/builder/brand-assets";
import { enqueueBuild } from "@/modules/builder/runner";

const asJson = (v: unknown) => v as Prisma.InputJsonValue;

// ---------- access ----------

export async function getSiteForOwnerOrAdmin(siteId: string, user: { id: string; role: string }) {
  const site = await db.site.findUnique({ where: { id: siteId }, include: { owner: { select: { id: true, name: true } } } });
  if (!site) return null;
  // Soft delete (management essentials): a DELETED site is invisible to its
  // owner — every owner-side route therefore 404s (SITE_NOT_FOUND) — while an
  // admin keeps access so the site can be inspected and restored.
  if (site.status === "DELETED" && user.role !== "ADMIN") return null;
  if (site.ownerId !== user.id && user.role !== "ADMIN") return null;
  return site;
}

/**
 * Role-aware site guards (workspace redesign + collaboration).
 *
 * SiteCollaborator rows (see identity/site-access) give registered users a
 * per-site role: EDITOR (content + visual editing) or MANAGER (editor powers
 * plus publish/domains/analytics/AI spends). OWNERSHIP stays separate —
 * delete, collaborator management and billing remain owner-only, which is why
 * the strict `getSiteForOwnerOrAdmin` above survives for those paths.
 */
export async function getSiteForEditor(siteId: string, user: { id: string; role: string }): Promise<Site | null> {
  const { requireSiteMember } = await import("@/modules/identity/site-access");
  const m = await requireSiteMember<Site>(siteId, user, "EDITOR");
  return m?.site ?? null;
}

export async function getSiteForManager(siteId: string, user: { id: string; role: string }): Promise<Site | null> {
  const { requireSiteMember } = await import("@/modules/identity/site-access");
  const m = await requireSiteMember<Site>(siteId, user, "MANAGER");
  return m?.site ?? null;
}

export async function parseSpec(site: { specJson: unknown }): Promise<SiteSpec | null> {
  // specJson is jsonb — already parsed; sanitizeSpec validates the shape.
  return sanitizeSpec(site.specJson);
}

// ---------- wizard / plan ----------

export async function createSiteFromIntake(
  user: { id: string; role: string },
  intake: Intake,
  uploadIds: string[],
  opts?: { logoUploadId?: string | null }
): Promise<{ siteId: string }> {
  // Quota: soft-overdraft policy (quota.ts) — refused only when the overage
  // grace is exhausted; otherwise the plan runs and overage is metered.
  await assertJobStartAllowed(user.id);

  // Sites limit: admin per-user override when set, else the active plan
  // (management essentials — one source of truth: billing.getEffectiveLimits).
  // Soft-deleted sites never count toward the limit.
  const { sitesLimit: limit } = await getEffectiveLimits(user.id);
  const count = await db.site.count({ where: { ownerId: user.id, status: { not: "DELETED" } } });
  if (count >= limit) throw new Error("SITES_LIMIT_REACHED");

  const base = safeSlug(intake.siteName) || "my-site";
  let slug = base;
  let n = 2;
  while (await db.site.findUnique({ where: { ownerId_slug: { ownerId: user.id, slug } } })) {
    slug = `${base}-${n++}`;
  }

  const site = await db.site.create({
    data: {
      ownerId: user.id,
      name: intake.siteName.trim(),
      slug,
      status: "PLANNING",
      domainMode: intake.domainMode,
      customDomain: intake.domainMode === "CUSTOM" ? intake.customDomain : null,
      intakeJson: asJson(intake),
    },
  });

  if (uploadIds.length > 0) {
    await db.upload.updateMany({
      where: { id: { in: uploadIds }, ownerId: user.id },
      data: { siteId: site.id },
    });
  }

  // Mark the brand-asset role AFTER the rows are attached to the site, then
  // materialize the logo as a READY MediaAsset so both the planner prompt
  // (intake.brandAssets) and the site header can reference it immediately.
  if (opts?.logoUploadId) {
    await db.upload.updateMany({
      where: { id: opts.logoUploadId, ownerId: user.id, siteId: site.id },
      data: { kind: "logo" },
    });
    // Best-effort: a failed materialization must not fail site creation —
    // the build runners re-run ensureBrandLogoAsset idempotently.
    await ensureBrandLogoAsset(site.id, user.id).catch(() => undefined);
  }

  return { siteId: site.id };
}

export async function generatePlan(
  siteId: string,
  user: { id: string; role: string },
  intake: Intake,
  showcaseSpec?: unknown
): Promise<SiteSpec> {
  const site = await getSiteForManager(siteId, user);
  if (!site) throw new Error("SITE_NOT_FOUND");

  const plan = await gatewayPlan(user.id, siteId, intake, showcaseSpec);

  // Commit as a version: first plan draft → BUILD, regeneration over an
  // existing spec → REBUILD (the replaced state stays recoverable, S3).
  const existingVersions = await db.siteVersion.count({ where: { siteId } });
  await commitSpec(siteId, plan.spec, existingVersions > 0 ? "REBUILD" : "BUILD", {
    label: existingVersions > 0 ? "plan regen" : "plan",
    blueprint: plan.blueprint,
    also: { status: "PLANNING", intakeJson: asJson(intake) },
  });
  return plan.spec;
}

/** Read the stored intake (for plan regeneration). */
export async function getStoredIntake(siteId: string, user: { id: string; role: string }): Promise<Intake | null> {
  const site = await getSiteForEditor(siteId, user);
  if (!site?.intakeJson || typeof site.intakeJson !== "object") return null;
  const parsed = site.intakeJson as Partial<Intake>;
  if (typeof parsed.siteName !== "string" || !Array.isArray(parsed.pages) || parsed.pages.length === 0) return null;
  return parsed as Intake;
}

// ---------- chat / revision ----------

export async function createRevisionPlan(
  siteId: string,
  user: { id: string; role: string },
  message: string,
  editorContext?: RevisionEditorContext
) {
  const site = await getSiteForManager(siteId, user);
  if (!site) throw new Error("SITE_NOT_FOUND");

  const spec = await parseSpec(site);
  if (!spec) throw new Error("SITE_HAS_NO_SPEC");

  const pending = await db.changePlan.findFirst({ where: { siteId, status: "PENDING" } });
  if (pending) throw new Error("PENDING_PLAN_EXISTS");

  const sectionList = spec.pages
    .map((p) => `${p.slug}: ${p.sections.map((s) => s.type).join(", ")}`)
    .join(" | ");

  // Phase 1 (S2, problem 4): hand the revision agent the actual conversation
  // so follow-ups ("make it shorter", "also change the tone") work. Read
  // BEFORE inserting the new user message; the last 8 entries are enough.
  const previousMessages = await db.message.findMany({
    where: { siteId },
    orderBy: { createdAt: "desc" },
    take: 8,
    select: { role: true, content: true },
  });
  const recentMessages = previousMessages
    .reverse()
    .map((m) => ({
      role: (m.role === "user" ? "user" : "assistant") as "user" | "assistant",
      content: m.content,
    }));

  const diff = await gatewayRevision(user.id, siteId, spec, message, sectionList, recentMessages, undefined, editorContext);

  await db.message.create({ data: { siteId, role: "user", content: message } });
  await db.message.create({ data: { siteId, role: "assistant", content: diff.summary } });

  const plan = await db.changePlan.create({
    data: { siteId, summary: diff.summary, diffJson: asJson(diff), status: "PENDING" },
  });
  return plan;
}

export async function createExtensionPlan(
  siteId: string,
  user: { id: string; role: string },
  description: string
) {
  const site = await getSiteForManager(siteId, user);
  if (!site) throw new Error("SITE_NOT_FOUND");

  const spec = await parseSpec(site);
  if (!spec) throw new Error("SITE_HAS_NO_SPEC");

  const pending = await db.changePlan.findFirst({ where: { siteId, status: "PENDING" } });
  if (pending) throw new Error("PENDING_PLAN_EXISTS");

  const diff = await gatewayExtend(user.id, siteId, spec, description);

  await db.message.create({ data: { siteId, role: "assistant", content: diff.summary } });

  const plan = await db.changePlan.create({
    data: { siteId, summary: diff.summary, diffJson: asJson(diff), status: "PENDING" },
  });
  return plan;
}

export async function applyChangePlan(
  planId: string,
  user: { id: string; role: string },
  opts: { deferBuild?: boolean } = {}
): Promise<ApplyOpsReport> {
  const plan = await db.changePlan.findUnique({ where: { id: planId }, include: { site: true } });
  if (!plan) throw new Error("PLAN_NOT_FOUND");
  const site = await getSiteForManager(plan.siteId, user);
  if (!site) throw new Error("SITE_NOT_FOUND");
  if (plan.status !== "PENDING") throw new Error("PLAN_NOT_PENDING");

  const spec = await parseSpec(site);
  if (!spec) throw new Error("SITE_HAS_NO_SPEC");

  // diffJson is jsonb; legacy rows written as raw strings are still tolerated.
  let ops: unknown[] = [];
  const rawDiff = plan.diffJson;
  if (typeof rawDiff === "string") {
    try {
      const parsed = JSON.parse(rawDiff) as { ops?: unknown };
      if (!Array.isArray(parsed.ops)) throw new Error("no ops array");
      ops = parsed.ops as unknown[];
    } catch {
      throw new Error("INVALID_DIFF");
    }
  } else if (rawDiff && typeof rawDiff === "object" && Array.isArray((rawDiff as { ops?: unknown }).ops)) {
    ops = (rawDiff as { ops: unknown[] }).ops;
  } else {
    throw new Error("INVALID_DIFF");
  }

  const report = applyOps(spec, ops as ChangePlanOp[], sanitizeBlueprint(site.blueprintJson));

  // Phase 5 (replaceImage op): when a chat edit swapped an imageQuery, the
  // cleared slot is refilled by the image pipeline in the background — the
  // apply returns immediately, the regenerated image lands as its own
  // CHAT_APPLY "image regen" version (append-only, nothing overwritten).
  const hasImageOps = (ops as ChangePlanOp[]).some((o) => o.type === "replaceImage");

  // Atomic apply: version (CHAT_APPLY) + spec swap + plan status in one tx.
  // The pre-apply spec is already in the ledger, so nothing can be lost.
  // Roadmap V8: an updateShell op ALSO rewrites the blueprint's shared shell
  // definition — persisted in the SAME commit (blueprint opt).
  await db.$transaction(async (tx) => {
    await commitSpec(
      plan.siteId,
      report.spec,
      "CHAT_APPLY",
      {
        label: plan.summary.slice(0, 140),
        changePlanId: planId,
        ...(report.blueprint ? { blueprint: report.blueprint } : {}),
      },
      tx
    );
    await tx.changePlan.update({ where: { id: planId }, data: { status: "APPLIED" } });
  });

  if (hasImageOps) {
    void regenerateImagesInBackground(plan.siteId, report.spec);
  }

  // Static/react engines SERVE THE BUNDLE, not the spec — a chat apply must
  // be materialized by a rebuild, otherwise the user's edit never reaches
  // the live site (production incident 2026-12-26: rewrites were invisible
  // on bundled sites; the legacy spec renderer had masked this). The rebuild
  // runs through the normal queue (sanitize + VERIFY gate included).
  // Roadmap V8: the editor task runner defers this per-plan rebuild and
  // materializes ONE rebuild after the whole batch settles.
  if (opts.deferBuild) return report;
  try {
    const siteRow = await db.site.findUnique({
      where: { id: plan.siteId },
      select: { ownerId: true, blueprintJson: true },
    });
    const engine =
      siteRow?.blueprintJson && typeof siteRow.blueprintJson === "object" && !Array.isArray(siteRow.blueprintJson)
        ? (siteRow.blueprintJson as { engine?: unknown }).engine
        : null;
    if (siteRow && (engine === "static" || engine === "react")) {
      await enqueueBuild(plan.siteId, siteRow.ownerId, "REVISION");
    }
  } catch {
    // BUILD_IN_PROGRESS (edit landed while a build runs — that build will
    // already pick up the newer spec) or a deleted site: nothing to do here,
    // the user can always rebuild manually.
  }

  return report;
}

// Fire-and-forget image refill after a replaceImage chat op. Never throws —
// failures are recorded inside the media pipeline (slot-level) and any
// unexpected error is logged; the site keeps its gradient fallback.
function regenerateImagesInBackground(siteId: string, baseSpec: SiteSpec): void {
  void (async () => {
    try {
      const spec = JSON.parse(JSON.stringify(baseSpec)) as SiteSpec;
      await runImagePipeline(siteId, spec, () => undefined);
      const siteNow = await db.site.findUnique({ where: { id: siteId }, select: { status: true } });
      if (!siteNow || siteNow.status === "DELETED") return;
      await commitSpec(siteId, spec, "CHAT_APPLY", { label: "image regen" });
    } catch (e) {
      console.error("[site-service] background image regen failed", e);
    }
  })();
}

export async function rejectChangePlan(planId: string, user: { id: string; role: string }) {
  const plan = await db.changePlan.findUnique({ where: { id: planId } });
  if (!plan) throw new Error("PLAN_NOT_FOUND");
  const site = await getSiteForManager(plan.siteId, user);
  if (!site) throw new Error("SITE_NOT_FOUND");
  if (plan.status !== "PENDING") throw new Error("PLAN_NOT_PENDING");
  await db.changePlan.update({ where: { id: planId }, data: { status: "REJECTED" } });
}

// ---------- content manager ----------

export async function updateContentTypeItems(
  siteId: string,
  user: { id: string; role: string },
  typeName: string,
  items: Record<string, unknown>[]
) {
  const site = await getSiteForEditor(siteId, user);
  if (!site) throw new Error("SITE_NOT_FOUND");
  const spec = await parseSpec(site);
  if (!spec) throw new Error("SITE_HAS_NO_SPEC");

  // Spec version lock (Phase 2): a PENDING ChangePlan was computed against the
  // spec BEFORE these edits. Applying it later starts from the saved spec, but
  // its rewrite ops carry text derived from the old content — the user's
  // just-saved edits would be silently overwritten. Refuse until the plan is
  // applied/discarded; the UI explains and links to the pending plan.
  const pending = await db.changePlan.count({ where: { siteId, status: "PENDING" } });
  if (pending > 0) throw new Error("PENDING_PLAN_LOCK");

  const ct = spec.contentTypes?.find((c) => c.name === typeName);
  if (!ct) throw new Error("CONTENT_TYPE_NOT_FOUND");

  ct.items = items;

  // Content-manager save → MANUAL version (user edits are first-class ledger
  // citizens and are protected by rollback, scenario S3).
  await commitSpec(siteId, spec, "MANUAL", { label: "content manager" });
  return ct;
}

// ---------- soft delete (management essentials) ----------

/**
 * Soft delete — the site is marked DELETED (status + deletedAt stamp) and
 * unpublished, but NOTHING is removed: spec, versions, chat, media assets
 * and job history all stay on disk, so an admin can restore the site later.
 * Callable by the owner OR an admin (route layer passes the same guard).
 * Effects:
 * - disappears from the owner's dashboard/lists (getSiteForOwnerOrAdmin 404s);
 * - stops counting toward the owner's plan site limit and dashboard stats;
 * - queued build/plan jobs are cancelled so the queue never revives it;
 * - a job already RUNNING finishes in the background but is barred from
 *   flipping the status back (see builder/runner.ts deleted-site guards).
 */
export async function softDeleteSite(siteId: string, user: { id: string; role: string }) {
  const site = await getSiteForOwnerOrAdmin(siteId, user);
  if (!site) throw new Error("SITE_NOT_FOUND");
  if (site.status === "DELETED") return { alreadyDeleted: true };

  return db.$transaction(async (tx) => {
    // Cancel queued jobs — a claimed job would set status BUILDING/READY and
    // resurrect the deleted site in the UI.
    await tx.buildJob.updateMany({
      where: { siteId, status: "QUEUED" },
      data: { status: "FAILED", resultJson: { error: "SITE_DELETED", code: "SITE_DELETED" } },
    });
    const updated = await tx.site.update({
      where: { id: siteId },
      data: { status: "DELETED", deletedAt: new Date(), published: false },
      select: { id: true, status: true, deletedAt: true },
    });
    return { alreadyDeleted: false, site: updated };
  });
}

/**
 * Undo a soft delete — admin-only (the owner cannot even see the site once
 * deleted). The site comes back as READY (spec exists) or DRAFT (plan never
 * finished); it stays unpublished — republishing is a deliberate act.
 */
export async function restoreDeletedSite(siteId: string, user: { id: string; role: string }) {
  const site = await getSiteForOwnerOrAdmin(siteId, user);
  if (!site) throw new Error("SITE_NOT_FOUND");
  if (site.status !== "DELETED") throw new Error("SITE_NOT_DELETED");

  const status = site.specJson ? "READY" : "DRAFT";
  return db.site.update({
    where: { id: siteId },
    data: { status, deletedAt: null, published: false },
    select: { id: true, status: true, deletedAt: true },
  });
}

export type { SiteSpecContentType };
