// Site module service — wizard/plan/build/chat/content operations over sites.
// Route handlers stay thin; everything DB-touching lives here.

import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import {
  gatewayPlan,
  gatewayRevision,
  gatewayExtend,
} from "@/modules/ai-gateway";
import type { Intake } from "@/modules/ai-gateway/mock/generate-site-spec";
import { applyOps, type ApplyOpsReport } from "@/modules/builder/diff";
import { commitSpec } from "@/modules/builder/versioning";
import { sanitizeSpec, safeSlug, type SiteSpec, type SiteSpecContentType, type ChangePlanOp } from "@/modules/ai-gateway/spec";
import { getUserQuota, QuotaExceededError } from "@/modules/ai-gateway/quota";
import { listStoredPaths } from "@/modules/media/service";
import { deleteSiteMedia } from "@/modules/media/store";

const asJson = (v: unknown) => v as Prisma.InputJsonValue;

// ---------- access ----------

export async function getSiteForOwnerOrAdmin(siteId: string, user: { id: string; role: string }) {
  const site = await db.site.findUnique({ where: { id: siteId }, include: { owner: { select: { id: true, name: true } } } });
  if (!site) return null;
  if (site.ownerId !== user.id && user.role !== "ADMIN") return null;
  return site;
}

export async function parseSpec(site: { specJson: unknown }): Promise<SiteSpec | null> {
  // specJson is jsonb — already parsed; sanitizeSpec validates the shape.
  return sanitizeSpec(site.specJson);
}

// ---------- wizard / plan ----------

export async function createSiteFromIntake(
  user: { id: string; role: string },
  intake: Intake,
  uploadIds: string[]
): Promise<{ siteId: string }> {
  const { remaining } = await getUserQuota(user.id);
  if (remaining <= 0) throw new QuotaExceededError(remaining, remaining);

  // Sites limit from the active plan
  const sub = await db.subscription.findFirst({
    where: { userId: user.id, status: "ACTIVE" },
    include: { plan: true },
  });
  const limit = sub?.plan.sitesLimit ?? 1;
  const count = await db.site.count({ where: { ownerId: user.id } });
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

  return { siteId: site.id };
}

export async function generatePlan(
  siteId: string,
  user: { id: string; role: string },
  intake: Intake,
  showcaseSpec?: unknown
): Promise<SiteSpec> {
  const site = await getSiteForOwnerOrAdmin(siteId, user);
  if (!site) throw new Error("SITE_NOT_FOUND");

  const spec = await gatewayPlan(user.id, siteId, intake, showcaseSpec);

  // Commit as a version: first plan draft → BUILD, regeneration over an
  // existing spec → REBUILD (the replaced state stays recoverable, S3).
  const existingVersions = await db.siteVersion.count({ where: { siteId } });
  await commitSpec(siteId, spec, existingVersions > 0 ? "REBUILD" : "BUILD", {
    label: existingVersions > 0 ? "plan regen" : "plan",
    also: { status: "PLANNING", intakeJson: asJson(intake) },
  });
  return spec;
}

/** Read the stored intake (for plan regeneration). */
export async function getStoredIntake(siteId: string, user: { id: string; role: string }): Promise<Intake | null> {
  const site = await getSiteForOwnerOrAdmin(siteId, user);
  if (!site?.intakeJson || typeof site.intakeJson !== "object") return null;
  const parsed = site.intakeJson as Partial<Intake>;
  if (typeof parsed.siteName !== "string" || !Array.isArray(parsed.pages) || parsed.pages.length === 0) return null;
  return parsed as Intake;
}

// ---------- chat / revision ----------

export async function createRevisionPlan(
  siteId: string,
  user: { id: string; role: string },
  message: string
) {
  const site = await getSiteForOwnerOrAdmin(siteId, user);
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

  const diff = await gatewayRevision(user.id, siteId, spec, message, sectionList, recentMessages);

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
  const site = await getSiteForOwnerOrAdmin(siteId, user);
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

export async function applyChangePlan(planId: string, user: { id: string; role: string }): Promise<ApplyOpsReport> {
  const plan = await db.changePlan.findUnique({ where: { id: planId }, include: { site: true } });
  if (!plan) throw new Error("PLAN_NOT_FOUND");
  const site = await getSiteForOwnerOrAdmin(plan.siteId, user);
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

  const report = applyOps(spec, ops as ChangePlanOp[]);

  // Atomic apply: version (CHAT_APPLY) + spec swap + plan status in one tx.
  // The pre-apply spec is already in the ledger, so nothing can be lost.
  await db.$transaction(async (tx) => {
    await commitSpec(
      plan.siteId,
      report.spec,
      "CHAT_APPLY",
      { label: plan.summary.slice(0, 140), changePlanId: planId },
      tx
    );
    await tx.changePlan.update({ where: { id: planId }, data: { status: "APPLIED" } });
  });

  return report;
}

export async function rejectChangePlan(planId: string, user: { id: string; role: string }) {
  const plan = await db.changePlan.findUnique({ where: { id: planId } });
  if (!plan) throw new Error("PLAN_NOT_FOUND");
  const site = await getSiteForOwnerOrAdmin(plan.siteId, user);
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
  const site = await getSiteForOwnerOrAdmin(siteId, user);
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

// ---------- misc ----------

export async function deleteSite(siteId: string, user: { id: string; role: string }) {
  const site = await getSiteForOwnerOrAdmin(siteId, user);
  if (!site) throw new Error("SITE_NOT_FOUND");
  await db.changePlan.deleteMany({ where: { siteId } });
  await db.message.deleteMany({ where: { siteId } });
  await db.buildJob.deleteMany({ where: { siteId } });
  await db.upload.deleteMany({ where: { siteId } });
  // Media retention (Phase 2): files live exactly as long as the site —
  // DB rows cascade with the site, the bytes are removed here.
  const mediaPaths = await listStoredPaths(siteId);
  await deleteSiteMedia(siteId, mediaPaths);
  // Keep the AI ledger (analytics), but detach it from the deleted site.
  await db.aiCall.updateMany({ where: { siteId }, data: { siteId: null } });
  await db.site.delete({ where: { id: siteId } });
}

export type { SiteSpecContentType };
