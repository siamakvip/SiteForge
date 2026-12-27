import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import { createSiteFromIntake } from "@/modules/builder/site-service";
import { enqueuePlanJob } from "@/modules/builder/plan-runner";
import type { Intake } from "@/modules/ai-gateway/mock/generate-site-spec";
import { assertJobStartAllowed } from "@/modules/ai-gateway/quota";
import { db } from "@/lib/db";
import { allow } from "@/lib/rate-limit";

function parseIntake(raw: unknown): Intake | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const siteName = typeof r.siteName === "string" ? r.siteName.trim() : "";
  if (siteName.length < 2) return null;
  const pages = Array.isArray(r.pages) ? r.pages.filter((p): p is string => typeof p === "string" && p.length > 0) : [];
  if (pages.length === 0) return null;
  const contentLocales = Array.isArray(r.contentLocales)
    ? (r.contentLocales.filter((l) => l === "en" || l === "fa") as ("en" | "fa")[])
    : [];
  if (contentLocales.length === 0) contentLocales.push("en");
  const domainMode = r.domainMode === "CUSTOM" ? "CUSTOM" : "SUBDOMAIN";
  return {
    siteName: siteName.slice(0, 80),
    businessType: typeof r.businessType === "string" ? r.businessType : "other",
    description: typeof r.description === "string" ? r.description.slice(0, 2000) : "",
    audience: typeof r.audience === "string" ? r.audience.slice(0, 300) : "",
    pages: pages.slice(0, 12),
    contentLocales,
    domainMode,
    customDomain: typeof r.customDomain === "string" ? r.customDomain.slice(0, 120) : undefined,
    theme: r.theme === "light" ? "light" : "dark",
    vibe: typeof r.vibe === "string" ? r.vibe : undefined,
    showcaseSlug: typeof r.showcaseSlug === "string" ? r.showcaseSlug : undefined,
    fileNames: Array.isArray(r.fileNames)
      ? (r.fileNames as unknown[])
          .filter((f): f is { filename: string; mime: string } =>
            typeof (f as { filename?: unknown })?.filename === "string")
          .slice(0, 10)
      : [],
  };
}

/**
 * Creates the site shell (status PLANNING) and enqueues a PLAN job, returning
 * `{ siteId, jobId }` immediately. The actual plan generation runs fire-and-
 * forget; clients follow it at GET /api/sites/[id]/plan-job and the
 * /dashboard/sites/[id]/planning page. Quota is checked synchronously so an
 * exhausted quota returns 402 right away instead of failing the job later.
 */
export async function POST(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  // Plan jobs are the most expensive operation in the product — 10 per user
  // per 5 minutes (build retries have their own smaller budget below).
  if (!allow(`plan:${guard.user.id}`, 10, 5 * 60_000)) {
    return bad("Too many generations in a short time. Please wait a few minutes.", 429);
  }

  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const intake = parseIntake(body?.intake);
    if (!intake) return errorResponse(new Error("INVALID_INTAKE"));

    const uploadIds = Array.isArray(body?.uploadIds)
      ? (body!.uploadIds as unknown[]).filter((u): u is string => typeof u === "string").slice(0, 10)
      : [];

    // Brand brief (production incident 2026-12-26): the logo uploaded at the
    // brief stage was stored but never marked, so the planner never knew it
    // existed and the generated site ignored it. The wizard now sends the
    // logo's upload id explicitly; the row is marked kind="logo" and the
    // filename is declared inside the intake so the planner honors it.
    const logoUploadId = typeof body?.logoUploadId === "string" && body.logoUploadId ? body.logoUploadId : null;
    const brandNotes = typeof body?.brandNotes === "string" ? body.brandNotes.trim().slice(0, 500) : "";
    if (logoUploadId && !uploadIds.includes(logoUploadId)) uploadIds.unshift(logoUploadId);

    let logoRow: { filename: string; mime: string } | null = null;
    if (logoUploadId) {
      logoRow = await db.upload.findFirst({
        where: { id: logoUploadId, ownerId: guard.user.id, siteId: null },
        select: { filename: true, mime: true },
      });
      if (!logoRow) return bad("Logo upload not found — upload it again.", 400, "UPLOAD_NOT_FOUND");
    }

    // Brand-guideline docs among the brief's uploads (kind="brandguide",
    // set by /api/uploads) are declared to the planner as authoritative.
    const brandGuideRows = uploadIds.length
      ? await db.upload.findMany({
          where: { id: { in: uploadIds }, ownerId: guard.user.id, siteId: null, kind: "brandguide" },
          select: { filename: true },
        })
      : [];

    if (logoRow || brandNotes || brandGuideRows.length > 0) {
      intake.brandAssets = {
        hasLogo: Boolean(logoRow),
        logoFileName: logoRow?.filename,
        logoMime: logoRow?.mime,
        brandGuideFileNames: brandGuideRows.map((r) => r.filename),
      };
      if (brandNotes) intake.brandNotes = brandNotes;
    }

    // Quota: soft-overdraft policy (quota.ts) — job starts are refused only
    // when the overage grace is exhausted; otherwise the job runs and every
    // over-quota call is metered precisely in the AiCall ledger.
    await assertJobStartAllowed(guard.user.id);

    const site = await createSiteFromIntake(guard.user, intake, uploadIds, { logoUploadId });
    let jobId: string;
    try {
      const job = await enqueuePlanJob(site.siteId, guard.user.id);
      jobId = job.id;
    } catch (e) {
      // Enqueue failed (sites limit etc.) — remove the orphan shell.
      await db.site.delete({ where: { id: site.siteId } }).catch(() => undefined);
      throw e;
    }

    return ok({ siteId: site.siteId, jobId });
  } catch (e) {
    return errorResponse(e);
  }
}
