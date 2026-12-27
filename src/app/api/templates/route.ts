import { db } from "@/lib/db";
import { ok, errorResponse } from "@/lib/api";

/**
 * Phase 5 (roadmap: template/industry library): public list of industry
 * templates for the wizard's "start from a template" flow. No auth needed —
 * the rows are marketing/starter data; specs stay internal (only the summary
 * shape goes out).
 */
export async function GET() {
  try {
    const rows = await db.showcase.findMany({
      where: { kind: "template" },
      orderBy: { createdAt: "asc" },
      select: {
        slug: true,
        title: true,
        description: true,
        coverGradient: true,
        tags: true,
        locale: true,
        bizType: true,
        templatePages: true,
      },
    });
    return ok({
      templates: rows.map((r) => ({
        slug: r.slug,
        title: r.title,
        description: r.description,
        coverGradient: r.coverGradient,
        tags: r.tags,
        locale: r.locale,
        bizType: r.bizType,
        pages: (r.templatePages ?? "").split(",").map((p) => p.trim()).filter(Boolean),
      })),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
