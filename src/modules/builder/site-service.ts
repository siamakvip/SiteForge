// Site module service — wizard/plan/build/chat/content operations over sites.
// Route handlers stay thin; everything DB-touching lives here.

import { db } from "@/lib/db";
import {
  gatewayPlan,
  gatewayRevision,
  gatewayExtend,
} from "@/modules/ai-gateway";
import type { Intake } from "@/modules/ai-gateway/mock/generate-site-spec";
import { applyOps } from "@/modules/builder/diff";
import { sanitizeSpec, safeSlug, type SiteSpec, type SiteSpecContentType } from "@/modules/ai-gateway/spec";
import { getUserQuota, QuotaExceededError } from "@/modules/ai-gateway/quota";

// ---------- access ----------

export async function getSiteForOwnerOrAdmin(siteId: string, user: { id: string; role: string }) {
  const site = await db.site.findUnique({ where: { id: siteId }, include: { owner: { select: { id: true, name: true } } } });
  if (!site) return null;
  if (site.ownerId !== user.id && user.role !== "ADMIN") return null;
  return site;
}

export async function parseSpec(site: { specJson: string | null }): Promise<SiteSpec | null> {
  if (!site.specJson) return null;
  try {
    return sanitizeSpec(JSON.parse(site.specJson));
  } catch {
    return null;
  }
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
      intakeJson: JSON.stringify(intake),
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

  await db.site.update({
    where: { id: siteId },
    data: { status: "PLANNING", specJson: JSON.stringify(spec), intakeJson: JSON.stringify(intake) },
  });
  return spec;
}

/** Read the stored intake (for plan regeneration). */
export async function getStoredIntake(siteId: string, user: { id: string; role: string }): Promise<Intake | null> {
  const site = await getSiteForOwnerOrAdmin(siteId, user);
  if (!site?.intakeJson) return null;
  try {
    return JSON.parse(site.intakeJson) as Intake;
  } catch {
    return null;
  }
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

  const diff = await gatewayRevision(user.id, siteId, spec, message, sectionList);

  await db.message.create({ data: { siteId, role: "user", content: message } });
  await db.message.create({ data: { siteId, role: "assistant", content: diff.summary } });

  const plan = await db.changePlan.create({
    data: { siteId, summary: diff.summary, diffJson: JSON.stringify(diff), status: "PENDING" },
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
    data: { siteId, summary: diff.summary, diffJson: JSON.stringify(diff), status: "PENDING" },
  });
  return plan;
}

export async function applyChangePlan(planId: string, user: { id: string; role: string }) {
  const plan = await db.changePlan.findUnique({ where: { id: planId }, include: { site: true } });
  if (!plan) throw new Error("PLAN_NOT_FOUND");
  const site = await getSiteForOwnerOrAdmin(plan.siteId, user);
  if (!site) throw new Error("SITE_NOT_FOUND");
  if (plan.status !== "PENDING") throw new Error("PLAN_NOT_PENDING");

  const spec = await parseSpec(site);
  if (!spec) throw new Error("SITE_HAS_NO_SPEC");

  let ops = [];
  try {
    ops = JSON.parse(plan.diffJson).ops ?? [];
  } catch {
    throw new Error("INVALID_DIFF");
  }

  const { spec: newSpec } = applyOps(spec, ops);

  await db.$transaction([
    db.site.update({
      where: { id: plan.siteId },
      data: { specJson: JSON.stringify(newSpec) },
    }),
    db.changePlan.update({ where: { id: planId }, data: { status: "APPLIED" } }),
  ]);

  return newSpec;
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

  const ct = spec.contentTypes?.find((c) => c.name === typeName);
  if (!ct) throw new Error("CONTENT_TYPE_NOT_FOUND");

  ct.items = items;

  await db.site.update({ where: { id: siteId }, data: { specJson: JSON.stringify(spec) } });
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
  // Keep the AI ledger (analytics), but detach it from the deleted site.
  await db.aiCall.updateMany({ where: { siteId }, data: { siteId: null } });
  await db.site.delete({ where: { id: siteId } });
}

export type { SiteSpecContentType };
