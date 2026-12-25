import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { errorResponse, ok } from "@/lib/api";
import { asciiPublicSlugBase } from "@/modules/publish/publish-service";

/**
 * Admin abuse queue (Phase 4). GET lists reports; PATCH triages one:
 *   action "unpublish" → resolve the reported site (publicSlug from the URL,
 *     path mode /s/{slug} or any URL containing it) and set published=false
 *   action "dismiss"   → close without action
 */
export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  try {
    const rows = await db.abuseReport.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
    return ok({ reports: rows });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PATCH(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as { id?: string; action?: string } | null;
  if (!body?.id || (body.action !== "unpublish" && body.action !== "dismiss")) {
    return errorResponse(new Error("INVALID_PAYLOAD"));
  }

  try {
    const report = await db.abuseReport.findUnique({ where: { id: body.id } });
    if (!report) throw new Error("REPORT_NOT_FOUND");

    if (body.action === "unpublish") {
      const slug = extractPublicSlug(report.url);
      const site = slug
        ? await db.site.findUnique({ where: { publicSlug: slug }, select: { id: true, slug: true } })
        : null;
      if (!site) throw new Error("SITE_NOT_FOUND");
      await db.site.update({ where: { id: site.id }, data: { published: false, publishedAt: null } });
      await db.abuseReport.update({
        where: { id: report.id },
        data: { status: "REVIEWED", action: `unpublished ${site.slug}` },
      });
      return ok({ success: true, unpublished: true });
    }

    await db.abuseReport.update({
      where: { id: report.id },
      data: { status: "REVIEWED", action: "dismissed" },
    });
    return ok({ success: true, unpublished: false });
  } catch (e) {
    return errorResponse(e);
  }
}

/** Best-effort: pull the publicSlug out of a reported URL. */
function extractPublicSlug(rawUrl: string): string | null {
  const m = rawUrl.match(/\/s\/([^/?#]+)/);
  if (m?.[1]) return safeDecode(m[1]);
  try {
    const u = new URL(rawUrl);
    // subdomain form {slug}.{host} → first label of the host
    const first = u.host.split(":")[0]?.split(".")[0];
    if (first && asciiPublicSlugBase(first, "probe") === first) return first;
  } catch {
    // not a URL — ignore
  }
  return null;
}

function safeDecode(v: string): string {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}
