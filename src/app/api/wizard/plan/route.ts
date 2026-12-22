import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { createSiteFromIntake, generatePlan } from "@/modules/builder/site-service";
import type { Intake } from "@/modules/ai-gateway/mock/generate-site-spec";
import { getSystemSettings, isRealAiConfigured } from "@/modules/ai-gateway/config";
import { getUserQuota } from "@/modules/ai-gateway/quota";
import { db } from "@/lib/db";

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

async function loadShowcaseSpec(showcaseSlug?: string): Promise<unknown> {
  if (!showcaseSlug) return undefined;
  const row = await db.showcase.findUnique({ where: { slug: showcaseSlug } });
  if (!row) return undefined;
  try {
    return JSON.parse(row.specJson);
  } catch {
    return undefined;
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const intake = parseIntake(body?.intake);
    if (!intake) return errorResponse(new Error("INVALID_INTAKE"));

    const uploadIds = Array.isArray(body?.uploadIds)
      ? (body!.uploadIds as unknown[]).filter((u): u is string => typeof u === "string").slice(0, 10)
      : [];

    const showcaseSpec = await loadShowcaseSpec(intake.showcaseSlug);

    const site = await createSiteFromIntake(guard.user, intake, uploadIds);
    try {
      await generatePlan(site.siteId, guard.user, intake, showcaseSpec);
    } catch (e) {
      // Plan failed (e.g. quota changed between check and call) — remove the shell site.
      await db.site.delete({ where: { id: site.siteId } }).catch(() => undefined);
      throw e;
    }

    const settings = await getSystemSettings();
    const { used, quota } = await getUserQuota(guard.user.id);

    return ok({
      siteId: site.siteId,
      provider: isRealAiConfigured(settings) ? settings!.aiModel : "mock",
      usage: { used, quota },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
