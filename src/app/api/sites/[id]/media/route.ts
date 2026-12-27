import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";
import { apiSiteMember } from "@/modules/identity/site-access";
import { commitSpec } from "@/modules/builder/versioning";
import { sanitizeSpec } from "@/modules/ai-gateway/spec";
import {
  uploadSiteMedia,
  getSiteMediaStatus,
  getSiteMediaStats,
  searchSiteMedia,
  MediaValidationError,
} from "@/modules/media/service";
import { runImagePipeline } from "@/modules/media/pipeline";

/**
 * Site media (Phase 2 + roadmap V7 archive):
 * GET  /api/sites/[id]/media            → status summary (owner/admin)
 * GET  /api/sites/[id]/media?query=…    → archive list + stats (V2 text
 *                                         search, V7 kind/tag filters)
 * POST /api/sites/[id]/media            → multipart upload ("file") → sf-media ref
 * POST /api/sites/[id]/media?retry=1    → regenerate FAILED/changed slots now
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;

  const member = await apiSiteMember(id, guard.user, "EDITOR");
  if (!member) {
    return bad("Site not found.", 404);
  }
  const site = member.site as import("@/generated/prisma/client").Site;

  const search = new URL(req.url).searchParams;
  const query = search.get("query");
  if (query !== null) {
    const [items, stats] = await Promise.all([
      searchSiteMedia(id, query, { kind: search.get("kind"), tag: search.get("tag") }),
      getSiteMediaStats(id),
    ]);
    return ok({ items, stats });
  }
  return ok({ status: await getSiteMediaStatus(id) });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  const { id } = await params;

  const member = await apiSiteMember(id, guard.user, "EDITOR");
  if (!member) {
    return bad("Site not found.", 404);
  }
  const site = member.site as import("@/generated/prisma/client").Site;

  // ---- retry mode: regenerate failed slots against the live spec ----
  const isRetry = new URL(req.url).searchParams.get("retry") === "1";
  if (isRetry) {
    // Same spec version lock as content-manager saves: the retry rewrites
    // sf-media refs in the spec and must not race a pending ChangePlan.
    const pendingPlans = await db.changePlan.count({ where: { siteId: site.id, status: "PENDING" } }).catch(() => 0);
    if (pendingPlans > 0) return bad("Apply or discard the pending change plan first.", 409, "PENDING_PLAN_LOCK");
    const spec = sanitizeSpec(site.specJson);
    if (!spec) return bad("Site has no valid spec.", 400);
    const stats = await runImagePipeline(id, spec, async (phase, msg) => {
      console.log(`[media:retry:${id}] ${phase}: ${msg}`);
    });
    // Persist updated refs as a MANUAL ledger version (protected by rollback).
    await commitSpec(id, spec, "MANUAL", { label: "image retry" });
    return ok({ retried: true, stats });
  }

  // ---- upload mode ----
  try {
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return bad("No file received.", 400);

    const media = await uploadSiteMedia(id, guard.user.id, file);
    return ok({ media });
  } catch (e) {
    // MediaValidationError codes are mapped in lib/api STATUS_BY_ERROR
    // (MEDIA_TYPE_NOT_ALLOWED → 415, MEDIA_TOO_LARGE → 413, MEDIA_EMPTY → 400);
    // errorResponse keeps the code for client-side translation.
    return errorResponse(e);
  }
}
